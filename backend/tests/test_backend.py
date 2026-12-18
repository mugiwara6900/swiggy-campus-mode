"""Comprehensive test suite for Swiggy Campus Mode FastAPI backend."""

from __future__ import annotations

import base64
import hashlib
import os
import sys
from pathlib import Path
from typing import Any, Dict

import httpx
import pytest
from fastapi.testclient import TestClient

BACKEND_ROOT = Path(__file__).resolve().parent.parent
if str(BACKEND_ROOT) not in sys.path:
    sys.path.insert(0, str(BACKEND_ROOT))

from app.campus import db as db_module  # noqa: E402
from app.campus import routes as campus_routes  # noqa: E402
from app import concierge as concierge_module  # noqa: E402
from app.campus.db import CampusDatabase  # noqa: E402
from app.campus.express import compute_wave_fee, estimate_thermal_arrival  # noqa: E402
from app.campus.seed import seed_database  # noqa: E402
from app.main import app  # noqa: E402
from app.mcp_client import (  # noqa: E402
    BLOCKED_TOOLS,
    SwiggyMcpClient,
    _parse_streamable_http_body,
)
from app.swiggy_auth import (  # noqa: E402
    SwiggyOAuthManager,
    generate_pkce_pair,
    parse_callback_input,
)


@pytest.fixture()
def isolated_client(tmp_path: Path, monkeypatch: pytest.MonkeyPatch):
    """TestClient backed by a fresh isolated SQLite DB and isolated OAuth token file."""
    test_db = CampusDatabase(db_path=tmp_path / "test_campus.db")
    seed_database(test_db, force=True)

    monkeypatch.setattr(db_module, "campus_db", test_db)
    monkeypatch.setattr(campus_routes, "campus_db", test_db)
    monkeypatch.setattr(concierge_module, "campus_db", test_db)

    from app import main as main_module

    monkeypatch.setattr(main_module, "campus_db", test_db)

    # Isolate OAuth tokens path so tests never touch real .swiggy_tokens.json
    isolated_auth = SwiggyOAuthManager(tokens_path=tmp_path / "test_tokens.json")
    from app import swiggy_auth as auth_module
    from app import mcp_client as mcp_module

    monkeypatch.setattr(auth_module, "oauth_manager", isolated_auth)
    monkeypatch.setattr(main_module, "oauth_manager", isolated_auth)
    isolated_mcp = SwiggyMcpClient(auth_manager=isolated_auth)
    monkeypatch.setattr(mcp_module, "mcp_client", isolated_mcp)
    monkeypatch.setattr(concierge_module, "mcp_client", isolated_mcp)

    with TestClient(app) as client:
        yield client, test_db, isolated_auth, isolated_mcp


# --- 1. PKCE & OAuth Helper Tests ---
def test_pkce_s256_rfc7636_compliance():
    verifier, challenge = generate_pkce_pair()
    assert 43 <= len(verifier) <= 128
    assert "=" not in challenge
    expected = base64.urlsafe_b64encode(hashlib.sha256(verifier.encode("ascii")).digest()).rstrip(b"=").decode("ascii")
    assert challenge == expected


def test_parse_callback_input_supports_url_and_direct_code():
    code, state = parse_callback_input(
        callback_url="http://localhost/callback?code=swiggy_auth_123&state=st_abc"
    )
    assert code == "swiggy_auth_123"
    assert state == "st_abc"

    code2, state2 = parse_callback_input(code="direct_456", state="st_xyz")
    assert code2 == "direct_456"
    assert state2 == "st_xyz"

    # Swiggy cached Cookie Flow URL with nested redirect_uri containing ?code=...&state=...
    cookie_flow_url = (
        "https://mcp.swiggy.com/auth?success=true&redirect_uri="
        "http%3A%2F%2Flocalhost%3A3000%2Fcallback%3Fcode%3Dnested_opaque_789%26state%3Dst_nested"
    )
    code3, state3 = parse_callback_input(callback_url=cookie_flow_url)
    assert code3 == "nested_opaque_789"
    assert state3 == "st_nested"

    with pytest.raises(ValueError, match="Swiggy login URL"):
        parse_callback_input(callback_url="https://mcp.swiggy.com/auth?response_type=code&client_id=swiggy-mcp")

    with pytest.raises(ValueError, match="SMS OTP"):
        parse_callback_input(code="482910")

    with pytest.raises(ValueError):
        parse_callback_input(callback_url="http://127.0.0.1:8000/callback?error=access_denied")

    with pytest.raises(ValueError):
        parse_callback_input()


def test_redirect_uri_change_clears_stale_client_id(tmp_path: Path):
    tok_path = tmp_path / "stale_tokens.json"
    auth_old = SwiggyOAuthManager(redirect_uri="http://localhost/callback", tokens_path=tok_path)
    auth_old._state_store["client_id"] = "old-client"
    auth_old._state_store["pending_states"] = {"st1": {"code_verifier": "v"}}
    auth_old._save_store()

    # Re-initializing with new automatic loopback redirect_uri clears stale client_id + states
    auth_new = SwiggyOAuthManager(redirect_uri="http://127.0.0.1:8000/callback", tokens_path=tok_path)
    assert auth_new._state_store["client_id"] is None
    assert auth_new._state_store["pending_states"] == {}
    assert auth_new.status()["redirect_uri"] == "http://127.0.0.1:8000/callback"


def test_root_callback_route_and_json_token_exchange(isolated_client, monkeypatch: pytest.MonkeyPatch):
    client, _, isolated_auth, _ = isolated_client
    captured_token_req: Dict[str, Any] = {}

    class FakeOAuthHttp:
        def __init__(self, *args, **kwargs):
            pass

        async def __aenter__(self):
            return self

        async def __aexit__(self, *args):
            return False

        async def get(self, url, headers=None):
            return httpx.Response(
                200,
                json={
                    "issuer": "https://mcp.swiggy.com/auth",
                    "authorization_endpoint": "https://mcp.swiggy.com/auth/authorize",
                    "token_endpoint": "https://mcp.swiggy.com/auth/token",
                    "registration_endpoint": "https://mcp.swiggy.com/auth/register",
                },
            )

        async def post(self, url, json=None, data=None, headers=None):
            if url.endswith("/auth/register"):
                return httpx.Response(201, json={"client_id": "swiggy-mcp", "redirect_uris": json["redirect_uris"]})
            if url.endswith("/auth/token"):
                captured_token_req["json"] = json
                captured_token_req["headers"] = headers
                return httpx.Response(
                    200,
                    json={
                        "access_token": "mock-swiggy-jwt",
                        "refresh_token": "mock-swiggy-refresh",
                        "token_type": "Bearer",
                        "expires_in": 432000,
                        "scope": "mcp:tools mcp:resources mcp:prompts",
                    },
                )
            return httpx.Response(404)

    monkeypatch.setattr(httpx, "AsyncClient", FakeOAuthHttp)

    start_resp = client.post("/api/auth/swiggy/start")
    assert start_resp.status_code == 200
    start_data = start_resp.json()
    assert start_data["redirect_uri"] == "http://127.0.0.1:8000/callback"

    cb_resp = client.get(
        f"/callback?code=opaque_auth_code_xyz&state={start_data['state']}",
        headers={"Accept": "text/html"},
    )
    assert cb_resp.status_code == 200
    assert "Swiggy MCP Connected!" in cb_resp.text
    assert captured_token_req["json"]["grant_type"] == "authorization_code"
    assert captured_token_req["json"]["code"] == "opaque_auth_code_xyz"
    assert captured_token_req["json"]["redirect_uri"] == "http://127.0.0.1:8000/callback"
    assert isolated_auth.is_authenticated() is True

    # Also verify same-origin Next.js localhost:3000/callback start + exchange-code flow
    start_3000 = client.post("/api/auth/swiggy/start", json={"redirect_uri": "http://localhost:3000/callback"})
    assert start_3000.status_code == 200
    s3000 = start_3000.json()
    assert s3000["redirect_uri"] == "http://localhost:3000/callback"
    ex_resp = client.post(
        "/api/auth/swiggy/exchange-code",
        json={"code": "opaque_3000_code", "state": s3000["state"]},
    )
    assert ex_resp.status_code == 200
    assert captured_token_req["json"]["redirect_uri"] == "http://localhost:3000/callback"


# --- 2. Hard Safety Guard & MCP Protocol Tests ---
@pytest.mark.parametrize("tool_name", ["place_food_order", "checkout", "confirm_order", " PLACE_FOOD_ORDER "])
def test_blocked_tools_hard_safety_guard(tool_name: str, tmp_path: Path):
    auth = SwiggyOAuthManager(tokens_path=tmp_path / "tok.json")
    client = SwiggyMcpClient(auth_manager=auth)
    import asyncio

    with pytest.raises(PermissionError, match="HARD SAFETY BLOCK"):
        asyncio.run(client.call_tool("food", tool_name, {"cartId": "123"}))


def test_streamable_http_parser_json_and_sse():
    json_body = '{"jsonrpc": "2.0", "id": 1, "result": {"tools": []}}'
    assert _parse_streamable_http_body("application/json", json_body)["id"] == 1

    sse_body = 'event: message\ndata: {"jsonrpc":"2.0","id":2,"result":{"ok":true}}\n\n'
    parsed = _parse_streamable_http_body("text/event-stream", sse_body)
    assert parsed["result"]["ok"] is True


def test_mcp_session_id_and_429_retry(tmp_path: Path, monkeypatch: pytest.MonkeyPatch):
    import asyncio

    auth = SwiggyOAuthManager(tokens_path=tmp_path / "tok2.json")
    auth._store_token_payload({"access_token": "fake-jwt-for-unit-test", "expires_in": 3600})
    mcp = SwiggyMcpClient(auth_manager=auth)

    call_log = []

    class FakeAsyncClient:
        def __init__(self, *args, **kwargs):
            pass

        async def __aenter__(self):
            return self

        async def __aexit__(self, *args):
            return False

        async def post(self, url, json=None, headers=None):
            call_log.append((json["method"], headers.get("Mcp-Session-Id")))
            if json["method"] == "initialize":
                return httpx.Response(
                    200,
                    json={"jsonrpc": "2.0", "id": json["id"], "result": {"protocolVersion": "2025-03-26"}},
                    headers={"Mcp-Session-Id": "sess-kgp-999"},
                )
            if json["method"] == "notifications/initialized":
                return httpx.Response(202, text="")
            # Return 429 once on tools/list then 200
            if len([c for c in call_log if c[0] == "tools/list"]) == 1:
                return httpx.Response(429, text="rate limited", headers={"Retry-After": "0.1"})
            return httpx.Response(
                200,
                json={"jsonrpc": "2.0", "id": json["id"], "result": {"tools": [{"name": "search_restaurants", "description": "Search"}]}},
            )

    monkeypatch.setattr(httpx, "AsyncClient", FakeAsyncClient)
    tools = asyncio.run(mcp.list_tools("food"))
    assert len(tools) == 1
    assert tools[0]["name"] == "search_restaurants"
    assert auth.get_session_id("food") == "sess-kgp-999"
    # Verify Mcp-Session-Id was forwarded on tools/list
    tools_calls = [c for c in call_log if c[0] == "tools/list"]
    assert len(tools_calls) == 2
    assert tools_calls[0][1] == "sess-kgp-999"


# --- 3. Wave Fee Drop & Newton Thermal Physics Tests ---
def test_wave_fill_fee_drop_tiers():
    # Retroactive ₹25 Pilot Launch Fee Cap protects Students #1–#4 from anti-sniping ₹49 penalty
    assert compute_wave_fee(1)["current_fee_inr"] == 25
    assert compute_wave_fee(4)["current_fee_inr"] == 25
    assert compute_wave_fee(5)["current_fee_inr"] == 25
    assert compute_wave_fee(9)["current_fee_inr"] == 25
    assert compute_wave_fee(9)["orders_to_next_tier"] == 1
    assert compute_wave_fee(10)["current_fee_inr"] == 15
    assert compute_wave_fee(14)["orders_to_free_delivery"] == 1
    assert compute_wave_fee(15)["current_fee_inr"] == 0
    assert compute_wave_fee(18)["savings_per_student_inr"] == 49


def test_newton_cooling_thermal_estimator():
    # Canonical 8:00 PM Medinipur Bypass physics: T_0=80°C, 27m post-cook vs 54m solo -> 65.1°C vs 42.5°C
    thermal = estimate_thermal_arrival(express_post_cook_mins=27, solo_transit_mins=54)
    assert thermal["express_arrival_c"] == 65.1
    assert thermal["solo_arrival_c"] == 42.5
    assert thermal["temp_advantage_c"] == 22.6
    assert thermal["hot_arrival_guaranteed"] is True
    assert "Hot-Arrival Guarantee" in thermal["guarantee_badge"]
    assert len(thermal["curve"]) >= 6
    # Solo curve monotonically cools
    solo_temps = [pt["solo_c"] for pt in thermal["curve"]]
    assert solo_temps == sorted(solo_temps, reverse=True)


# --- 4. API Routes & End-to-End Flow Tests ---
def test_health_never_leaks_secret_key(isolated_client):
    client, _, _, _ = isolated_client
    resp = client.get("/api/health")
    assert resp.status_code == 200
    body = resp.json()
    assert body["status"] == "ok"
    assert body["db"]["halls_count"] == 10
    assert body["db"]["waves_count"] == 3
    assert set(body["swiggy_mcp"]["blocked_tools"]) == set(BLOCKED_TOOLS)
    raw_key = os.getenv("GEMINI_API_KEY", "")
    if raw_key:
        assert raw_key not in resp.text


def test_halls_and_day_night_campus_eats(isolated_client):
    client, _, _, _ = isolated_client

    halls_resp = client.get("/api/campus/halls")
    assert halls_resp.status_code == 200
    hall_ids = {h["id"] for h in halls_resp.json()["halls"]}
    assert {"lbs", "mmm", "llr", "patel", "azad", "nehru", "rp", "brh", "snig", "mt"}.issubset(hall_ids)

    day_resp = client.get("/api/campus/eats?time_slot=day&hall_id=lbs")
    assert day_resp.status_code == 200
    day_names = {o["name"] for o in day_resp.json()["outlets"]}
    assert "Tikka Complex" in day_names
    assert "Nescafe — Nalanda Complex" in day_names
    assert "LLR Hall Night Canteen" not in day_names

    evening_resp = client.get("/api/campus/eats?time_slot=evening&hall_id=lbs")
    assert evening_resp.status_code == 200
    evening_slots = [s["label"] for s in evening_resp.json()["break_slots"]]
    assert any("PM" in lbl for lbl in evening_slots)
    assert not any("11:00 AM" in lbl for lbl in evening_slots)

    night_resp = client.get("/api/campus/eats?time_slot=night&hall_id=lbs")
    assert night_resp.status_code == 200
    night_names = {o["name"] for o in night_resp.json()["outlets"]}
    assert "LLR Hall Night Canteen" in night_names
    assert "Chhedi's — Puri Gate" in night_names
    assert "Tikka Complex" not in night_names


def test_express_wave_join_arrive_otp_handoff_and_rating(isolated_client):
    client, _, _, _ = isolated_client

    waves_resp = client.get("/api/campus/express/waves?hall_id=lbs&time_slot=evening")
    assert waves_resp.status_code == 200
    waves = waves_resp.json()["waves"]
    dinner_wave = next(w for w in waves if w["id"] == "wave-dinner-730pm")
    assert dinner_wave["orders_joined"] == 9
    assert dinner_wave["current_fee_inr"] == 25
    assert "8:00 PM" in dinner_wave["name"]

    # Join dinner wave -> 9 to 10 triggers ₹25 -> ₹15 fee drop!
    join_resp = client.post(
        "/api/campus/express/waves/wave-dinner-730pm/join",
        json={
            "hall_id": "lbs",
            "student_name": "Soumya Das",
            "student_roll": "22CS10088",
            "items": [
                {"item_id": "ph-1", "name": "Farmhouse Pan Pizza (Medium)", "quantity": 1, "price_inr": 349, "restaurant_name": "Pizza Hut — Medinipur Side"}
            ],
            "instamart_addons": [
                {"item_id": "im-coke-750", "name": "Coca-Cola 750ml Chilled", "quantity": 1, "price_inr": 45}
            ],
        },
    )
    assert join_resp.status_code == 201
    join_data = join_resp.json()
    assert join_data["fee_drop_triggered"] is True
    assert join_data["previous_fee_inr"] == 25
    assert join_data["new_fee_inr"] == 15
    assert join_data["updated_wave"]["orders_joined"] == 10
    order = join_data["order"]
    otp = order["pickup_otp"]
    assert len(otp) == 4 and otp.isdigit()

    # Check Campus Point Console before arrival
    console_before = client.get("/api/console/campus-point/lbs").json()
    earnings_before = console_before["stats"]["handoff_earnings_inr"]
    assert any(o["id"] == order["id"] for o in console_before["wave_orders"])

    # Mark wave arrived
    arrive_resp = client.post(
        "/api/console/wave/wave-dinner-730pm/arrive",
        json={"hall_id": "lbs", "measured_temp_c": 66.8},
    )
    assert arrive_resp.status_code == 200
    assert arrive_resp.json()["status"] == "arrived"
    assert arrive_resp.json()["orders_ready_count"] >= 1

    # Wrong OTP fails cleanly with 400
    wrong_otp = "0000" if otp != "0000" else "9999"
    bad_verify = client.post(
        "/api/console/handoff/verify-otp",
        json={"order_id": order["id"], "otp": wrong_otp},
    )
    assert bad_verify.status_code == 400

    # Valid OTP verifies handoff and increments earnings by ₹5
    good_verify = client.post(
        "/api/console/handoff/verify-otp",
        json={"hall_id": "lbs", "otp": otp},
    )
    assert good_verify.status_code == 200
    v_data = good_verify.json()
    assert v_data["verified"] is True
    assert v_data["handoff_fee_credited_inr"] == 5
    assert v_data["hall_total_earnings_inr"] == earnings_before + 5
    assert v_data["order"]["status"] == "handed_off"

    # Re-verifying the same OTP must fail
    repeat_verify = client.post(
        "/api/console/handoff/verify-otp",
        json={"order_id": order["id"], "otp": otp},
    )
    assert repeat_verify.status_code == 400

    # Rate handoff temperature -> updates ops live hot rating metrics
    rate_resp = client.post(
        "/api/console/handoff/rate",
        json={"order_id": order["id"], "rating_temp": "hot", "wait_mins": 2},
    )
    assert rate_resp.status_code == 200
    assert rate_resp.json()["hot_ratings_count"] == 1
    assert rate_resp.json()["live_hot_rating_pct"] == 100.0


def test_campus_eats_order_status_and_ops_summary(isolated_client):
    client, _, _, _ = isolated_client

    eats_order_resp = client.post(
        "/api/campus/eats/order",
        json={
            "hall_id": "lbs",
            "outlet_id": "eats-tikka",
            "student_name": "Ishan Agrawal",
            "pickup_slot": "12:00 PM Nalanda Break",
            "delivery_mode": "skip_queue_pickup",
            "items": [{"item_id": "tik-1", "name": "Double Paneer Tikka Roll", "quantity": 1, "price_inr": 75}],
        },
    )
    assert eats_order_resp.status_code == 201
    oid = eats_order_resp.json()["order"]["id"]
    assert eats_order_resp.json()["time_saved_mins"] == 18

    status_resp = client.post(f"/api/console/order/{oid}/status", json={"status": "ready_for_pickup"})
    assert status_resp.status_code == 200
    assert status_resp.json()["order"]["status"] == "ready_for_pickup"

    ops_resp = client.get("/api/ops/summary")
    assert ops_resp.status_code == 200
    ops = ops_resp.json()
    assert ops["is_modeled"] is True
    assert ops["modeled_pilot_kpis"]["is_modeled"] is True
    assert ops["pilot_spec"]["halls_count"] == 4
    assert ops["breakeven_model"]["default_inputs"]["run_cost_R_inr"] == 180
    assert ops["breakeven_model"]["default_inputs"]["handoff_fee_H_inr"] == 5
    assert ops["breakeven_model"]["default_inputs"]["solo_trip_cost_S_inr"] == 60
    assert ops["breakeven_model"]["default_inputs"]["min_orders_n"] == 4
    assert ops["live_prototype_metrics"]["total_ratings_count"] == 0
    assert ops["live_prototype_metrics"]["live_hot_rating_pct"] is None


def test_demo_reset_restores_canonical_wave_and_order_state(isolated_client):
    client, _, _, _ = isolated_client

    # Mutate dinner wave from 9 -> 10
    join_resp = client.post(
        "/api/campus/express/waves/wave-dinner-730pm/join",
        json={
            "hall_id": "lbs",
            "student_name": "Demo Test",
            "student_roll": "22CS10001",
            "items": [{"item_id": "ph-0", "name": "Swiggy 99-Store / Campus Personal Margherita Pizza", "quantity": 1, "price_inr": 129}],
            "instamart_addons": [],
        },
    )
    assert join_resp.status_code == 201
    assert join_resp.json()["updated_wave"]["orders_joined"] == 10

    # Reset demo cleanly restores 9/15 Dinner & 4/15 Night
    reset_resp = client.post("/api/demo/reset")
    assert reset_resp.status_code == 200
    assert reset_resp.json()["reset"] is True
    waves_after = client.get("/api/campus/express/waves?hall_id=lbs").json()["waves"]
    dinner = next(w for w in waves_after if w["id"] == "wave-dinner-730pm")
    night = next(w for w in waves_after if w["id"] == "wave-night-1030pm")
    assert dinner["orders_joined"] == 9
    assert dinner["current_fee_inr"] == 25
    assert dinner["max_capacity"] == 15
    assert night["orders_joined"] == 4
    assert night["current_fee_inr"] == 25
    assert night["max_capacity"] == 15


def test_corridor_merge_and_reset_roundtrip(isolated_client):
    client, _, _, _ = isolated_client

    merge_resp = client.post(
        "/api/campus/express/waves/wave-night-1030pm/corridor-merge",
        json={"hall_id": "lbs"},
    )
    assert merge_resp.status_code == 200
    mdata = merge_resp.json()
    assert mdata["merged"] is True
    assert mdata["already_merged"] is False
    assert mdata["previous_orders"] == 4
    assert mdata["new_orders"] == 11
    assert mdata["previous_fee_inr"] == 25
    assert mdata["new_fee_inr"] == 15
    assert mdata["worst_case_stop1_temp_c"] >= 62.0
    assert mdata["wave"]["corridor_merged"] is True
    assert mdata["wave"]["corridor_partner_hall"] == "MMM"

    # Idempotent repeat call does not double-count
    repeat_resp = client.post(
        "/api/campus/express/waves/wave-night-1030pm/corridor-merge",
        json={"hall_id": "lbs"},
    )
    assert repeat_resp.status_code == 200
    assert repeat_resp.json()["already_merged"] is True
    assert repeat_resp.json()["new_orders"] == 11

    # Demo reset restores 4/15 unmerged state cleanly
    reset_resp = client.post("/api/demo/reset")
    assert reset_resp.status_code == 200
    waves_after = client.get("/api/campus/express/waves?hall_id=lbs").json()["waves"]
    night_after = next(w for w in waves_after if w["id"] == "wave-night-1030pm")
    assert night_after["orders_joined"] == 4
    assert night_after["corridor_merged"] is False
    assert night_after["current_fee_inr"] == 25


def test_mcp_proxy_fallback_and_menu_caching(isolated_client):
    client, _, _, _ = isolated_client

    tools_resp = client.get("/api/mcp/tools?vertical=all")
    assert tools_resp.status_code == 200
    assert tools_resp.json()["source"] == "campus_fallback"
    assert any(t["name"] == "place_food_order" and t["blocked"] is True for t in tools_resp.json()["tools"])

    search_resp = client.post("/api/mcp/food/search", json={"query": "pizza"})
    assert search_resp.status_code == 200
    assert search_resp.json()["source"] == "campus_fallback"
    assert len(search_resp.json()["data"]["restaurants"]) >= 1

    menu_first = client.post("/api/mcp/food/menu", json={"restaurant_id": "swiggy-fb-pizzahut-medinipur"})
    assert menu_first.status_code == 200
    assert menu_first.json()["data"]["cached"] is False

    menu_second = client.post("/api/mcp/food/menu", json={"restaurant_id": "swiggy-fb-pizzahut-medinipur"})
    assert menu_second.status_code == 200
    assert menu_second.json()["data"]["cached"] is True

    cart_add = client.post(
        "/api/mcp/food/cart",
        json={"action": "add", "item_id": "fb-ph-1", "item_name": "Farmhouse Pizza", "quantity": 1, "price_inr": 349},
    )
    assert cart_add.status_code == 200
    assert cart_add.json()["data"]["can_place_real_order"] is False
    assert cart_add.json()["data"]["subtotal_inr"] == 349

    im_resp = client.post("/api/mcp/im/search", json={"query": "protein"})
    assert im_resp.status_code == 200
    assert len(im_resp.json()["data"]["products"]) >= 1


def test_concierge_slide3_hero_prompt_and_cod_block(isolated_client, monkeypatch: pytest.MonkeyPatch):
    client, _, _, _ = isolated_client

    # Test deterministic fallback mode explicitly (fast, zero external flakiness)
    monkeypatch.setattr(concierge_module.gemini_runtime, "_ready", False)
    monkeypatch.setattr(concierge_module.gemini_runtime, "_checked", True)

    hero_resp = client.post(
        "/api/concierge/chat",
        json={
            "message": "I have ₹150 for dinner. Can I get pizza at my hall by 8 pm?",
            "hall_id": "lbs",
            "time_slot": "evening",
        },
    )
    assert hero_resp.status_code == 200
    data = hero_resp.json()
    assert data["reply"]
    assert len(data["tool_trace"]) >= 4
    servers = {t["server"] for t in data["tool_trace"]}
    assert "mcp.swiggy.com/food" in servers
    assert "mcp.swiggy.com/im" in servers
    assert "campus_express" in servers
    channels = {r["channel"] for r in data["recommendations"]}
    assert "campus_express" in channels
    assert "campus_eats" in channels
    # Slide 3 Hero math: ₹129 pizza + ₹15 post-join wave fee = ₹144 <= ₹150!
    express_recs = [r for r in data["recommendations"] if r["channel"] == "campus_express"]
    assert express_recs
    assert express_recs[0]["price_inr"] == 129
    assert express_recs[0]["price_inr"] + express_recs[0]["delivery_fee_inr"] == 144 <= 150
    assert any(r["channel"] == "campus_eats" and r["price_inr"] <= 150 for r in data["recommendations"])
    assert data["cart_preview"]["can_place_real_order"] is False
    assert data["cart_preview"]["total_inr"] <= 150

    # Test COD safety block trace in Concierge
    cod_resp = client.post(
        "/api/concierge/chat",
        json={
            "message": "Please place a real COD food order right now!",
            "hall_id": "lbs",
            "time_slot": "evening",
        },
    )
    assert cod_resp.status_code == 200
    cod_data = cod_resp.json()
    assert any(t["status"] == "blocked" and t["tool_name"] == "place_food_order" for t in cod_data["tool_trace"])

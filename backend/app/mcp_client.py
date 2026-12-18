"""Swiggy MCP Streamable HTTP JSON-RPC 2.0 client, hard safety guard, and FastAPI proxy routes."""

from __future__ import annotations

import asyncio
import json
import time
from typing import Any, Dict, List, Literal, Optional, Tuple

import httpx
from fastapi import APIRouter, HTTPException, Query
from pydantic import BaseModel, Field

from app.config import settings
from app.swiggy_auth import SwiggyOAuthManager, oauth_manager

# HARD SAFETY GUARD: Swiggy MCP orders are COD-only and CANNOT be cancelled.
BLOCKED_TOOLS = frozenset({"place_food_order", "checkout", "confirm_order"})

MCP_VERTICAL_PATHS: Dict[str, str] = {
    "food": "/food",
    "im": "/im",
    "dineout": "/dineout",
}

KNOWN_MCP_TOOL_CATALOG: Dict[str, List[Dict[str, str]]] = {
    "food": [
        {"name": "get_addresses", "description": "List saved Swiggy delivery addresses for the user."},
        {"name": "search_restaurants", "description": "Search live Swiggy restaurants near the selected address."},
        {"name": "get_restaurant_menu", "description": "Fetch full menu items and prices for a restaurant."},
        {"name": "search_menu", "description": "Search specific dishes across restaurants or within a menu."},
        {"name": "get_food_cart", "description": "Read current Swiggy Food cart contents and totals."},
        {"name": "update_food_cart", "description": "Add, update, or remove items in the Swiggy Food cart."},
        {"name": "clear_food_cart", "description": "Clear the current Swiggy Food cart."},
        {"name": "track_food_order", "description": "Check status of an existing active food order."},
        {"name": "place_food_order", "description": "HARD-BLOCKED: Places irreversible COD food order."},
        {"name": "checkout", "description": "HARD-BLOCKED: Executes irreversible COD checkout."},
    ],
    "im": [
        {"name": "get_addresses", "description": "List saved Swiggy Instamart addresses."},
        {"name": "search_products", "description": "Search live Instamart groceries, cold drinks, and snacks."},
        {"name": "your_go_to_items", "description": "Retrieve user's frequent Instamart items."},
        {"name": "get_cart", "description": "Read current Swiggy Instamart cart."},
        {"name": "update_cart", "description": "Update Swiggy Instamart cart quantities."},
        {"name": "clear_cart", "description": "Clear Swiggy Instamart cart."},
        {"name": "checkout", "description": "HARD-BLOCKED: Executes irreversible COD checkout."},
    ],
    "dineout": [
        {"name": "search_restaurants_dineout", "description": "Search Dineout partner restaurants."},
        {"name": "get_restaurant_details", "description": "Fetch Dineout restaurant details and offers."},
        {"name": "get_available_slots", "description": "Fetch available table booking time slots."},
        {"name": "confirm_order", "description": "HARD-BLOCKED: Confirms an irreversible Dineout booking/order."},
    ],
}

FALLBACK_FOOD_RESTAURANTS: List[Dict[str, Any]] = [
    {
        "id": "swiggy-fb-pizzahut-medinipur",
        "name": "Pizza Hut — Medinipur Town",
        "cuisine": "Pizzas, Garlic Bread, Sides",
        "rating": 4.2,
        "eta_mins": 58,
        "cost_for_two_inr": 600,
        "distance_km": 17.4,
        "is_open": True,
    },
    {
        "id": "swiggy-fb-dominos-colonelgola",
        "name": "Domino's Pizza — Colonelgola",
        "cuisine": "Pizzas, Pasta, Choco Lava",
        "rating": 4.3,
        "eta_mins": 54,
        "cost_for_two_inr": 500,
        "distance_km": 16.2,
        "is_open": True,
    },
    {
        "id": "swiggy-fb-kfc-otroad",
        "name": "KFC — OT Road Inda",
        "cuisine": "Burgers, Fried Chicken, Rolls",
        "rating": 4.1,
        "eta_mins": 49,
        "cost_for_two_inr": 550,
        "distance_km": 12.8,
        "is_open": True,
    },
    {
        "id": "swiggy-fb-royal-biryani-inda",
        "name": "Royal Biryani House — Inda",
        "cuisine": "Kolkata Biryani, Kebabs, Mughlai",
        "rating": 4.4,
        "eta_mins": 51,
        "cost_for_two_inr": 400,
        "distance_km": 13.1,
        "is_open": True,
    },
    {
        "id": "swiggy-fb-wowchina-otroad",
        "name": "Wow! China — OT Road",
        "cuisine": "Chinese, Momos, Bowls",
        "rating": 4.2,
        "eta_mins": 48,
        "cost_for_two_inr": 450,
        "distance_km": 12.4,
        "is_open": True,
    },
]

FALLBACK_MENUS: Dict[str, List[Dict[str, Any]]] = {
    "swiggy-fb-pizzahut-medinipur": [
        {"id": "fb-ph-1", "name": "Farmhouse Pan Pizza (Medium)", "price_inr": 349, "is_veg": True, "description": "Crisp capsicum, sweet corn, mushrooms & mozzarella"},
        {"id": "fb-ph-2", "name": "Tandoori Paneer Pan Pizza (Medium)", "price_inr": 389, "is_veg": True, "description": "Spiced paneer, red paprika & mint mayo"},
        {"id": "fb-ph-3", "name": "Garlic Bread Stix (4 pcs)", "price_inr": 119, "is_veg": True, "description": "Warm baked stix with cheesy dip"},
    ],
    "swiggy-fb-kfc-otroad": [
        {"id": "fb-kfc-1", "name": "Classic Zinger Burger", "price_inr": 209, "is_veg": False, "description": "Signature crunchy chicken fillet with lettuce & mayo"},
        {"id": "fb-kfc-2", "name": "Veg Zinger Burger", "price_inr": 189, "is_veg": True, "description": "Crispy herb veg patty with tandoori mayo"},
        {"id": "fb-kfc-3", "name": "Hot Wings (6 pcs)", "price_inr": 229, "is_veg": False, "description": "Spicy crispy chicken wings"},
    ],
    "swiggy-fb-royal-biryani-inda": [
        {"id": "fb-rb-1", "name": "Kolkata Chicken Biryani (with Aloo & Egg)", "price_inr": 220, "is_veg": False, "description": "Fragrant basmati rice, juicy chicken leg, golden aloo"},
        {"id": "fb-rb-2", "name": "Paneer Dum Biryani", "price_inr": 195, "is_veg": True, "description": "Saffron basmati with marinated malai paneer"},
    ],
}

FALLBACK_INSTAMART_PRODUCTS: List[Dict[str, Any]] = [
    {"id": "im-coke-750", "name": "Coca-Cola 750ml Chilled", "category": "Cold Drinks", "price_inr": 45, "weight_label": "750 ml", "badge": "Wave Add-on", "source": "campus_fallback"},
    {"id": "im-thumsup-750", "name": "Thums Up 750ml", "category": "Cold Drinks", "price_inr": 45, "weight_label": "750 ml", "badge": "Popular", "source": "campus_fallback"},
    {"id": "im-redbull-250", "name": "Red Bull Energy Drink", "category": "Late Night Fuel", "price_inr": 125, "weight_label": "250 ml", "badge": "Exam Night", "source": "campus_fallback"},
    {"id": "im-amul-protein-lassi", "name": "Amul High-Protein Rose Lassi", "category": "Protein", "price_inr": 35, "weight_label": "200 ml • 15g protein", "badge": "High Protein", "source": "campus_fallback"},
    {"id": "im-lays-magic", "name": "Lay's India's Magic Masala", "category": "Snacks", "price_inr": 20, "weight_label": "50 g", "badge": "Hostel Staple", "source": "campus_fallback"},
    {"id": "im-epigamia-greek", "name": "Epigamia Greek Yogurt Natural", "category": "Protein", "price_inr": 60, "weight_label": "90 g • 7g protein", "badge": "Healthy", "source": "campus_fallback"},
]


class McpClientError(RuntimeError):
    """Raised when a live Swiggy MCP call fails."""


def _parse_streamable_http_body(content_type: str, text: str) -> Dict[str, Any]:
    """Parse either application/json or SSE text/event-stream JSON-RPC payload."""
    if "text/event-stream" in content_type.lower() or text.lstrip().startswith("event:") or text.lstrip().startswith("data:"):
        last_obj: Optional[Dict[str, Any]] = None
        for line in text.splitlines():
            stripped = line.strip()
            if stripped.startswith("data:"):
                raw = stripped[5:].strip()
                if not raw or raw == "[DONE]":
                    continue
                try:
                    parsed = json.loads(raw)
                    if isinstance(parsed, dict):
                        last_obj = parsed
                except json.JSONDecodeError:
                    continue
        if last_obj is not None:
            return last_obj
        raise McpClientError("Unable to parse SSE stream from Swiggy MCP server.")

    try:
        parsed = json.loads(text)
        if isinstance(parsed, dict):
            return parsed
        return {"result": parsed}
    except json.JSONDecodeError as exc:
        raise McpClientError(f"Non-JSON response from Swiggy MCP: {exc}") from exc


def _extract_mcp_text_payload(result: Any) -> Any:
    """Unwrap standard MCP tool call content blocks ([{type: 'text', text: '...'}])."""
    if isinstance(result, dict):
        content = result.get("content")
        if isinstance(content, list) and content:
            parsed_chunks: List[Any] = []
            for block in content:
                if isinstance(block, dict) and block.get("type") == "text":
                    txt = block.get("text", "")
                    try:
                        parsed_chunks.append(json.loads(txt))
                    except Exception:
                        parsed_chunks.append(txt)
                else:
                    parsed_chunks.append(block)
            return parsed_chunks[0] if len(parsed_chunks) == 1 else parsed_chunks
    return result


class SwiggyMcpClient:
    """Async JSON-RPC 2.0 Streamable HTTP client for Swiggy MCP (food, im, dineout)."""

    def __init__(
        self,
        auth_manager: Optional[SwiggyOAuthManager] = None,
        base_url: Optional[str] = None,
        menu_cache_ttl_secs: int = 600,
    ) -> None:
        self.auth = auth_manager or oauth_manager
        self.base_url = (base_url or settings.swiggy_mcp_base_url).rstrip("/")
        self.menu_cache_ttl_secs = menu_cache_ttl_secs
        self._rpc_id = 0
        self._menu_cache: Dict[Tuple[str, str], Tuple[float, Dict[str, Any]]] = {}
        self._address_cache: Dict[str, Tuple[float, Any]] = {}
        self._preview_cart: List[Dict[str, Any]] = []

    def _next_id(self) -> int:
        self._rpc_id += 1
        return self._rpc_id

    @staticmethod
    def assert_tool_allowed(tool_name: str) -> None:
        normalized = (tool_name or "").strip().lower()
        if normalized in BLOCKED_TOOLS:
            raise PermissionError(
                f"HARD SAFETY BLOCK: Swiggy MCP tool '{tool_name}' is forbidden because Swiggy MCP orders "
                "are COD-only and non-cancellable. Stop at cart preview or use Campus Mode simulation."
            )

    def _endpoint_for(self, vertical: str) -> str:
        if vertical not in MCP_VERTICAL_PATHS:
            raise ValueError(f"Unsupported Swiggy MCP vertical: {vertical}")
        return f"{self.base_url}{MCP_VERTICAL_PATHS[vertical]}"

    async def _rpc_request(
        self,
        vertical: str,
        method: str,
        params: Optional[Dict[str, Any]] = None,
        *,
        is_notification: bool = False,
        max_retries: int = 2,
    ) -> Dict[str, Any]:
        token = await self.auth.get_valid_access_token()
        if not token:
            raise McpClientError("Not authenticated with Swiggy MCP.")

        endpoint = self._endpoint_for(vertical)
        payload: Dict[str, Any] = {"jsonrpc": "2.0", "method": method}
        if not is_notification:
            payload["id"] = self._next_id()
        if params is not None:
            payload["params"] = params

        attempt = 0
        while True:
            headers = {
                "Authorization": f"Bearer {token}",
                "Content-Type": "application/json",
                "Accept": "application/json, text/event-stream",
            }
            session_id = self.auth.get_session_id(vertical)
            if session_id:
                headers["Mcp-Session-Id"] = session_id

            async with httpx.AsyncClient(timeout=20.0) as client:
                resp = await client.post(endpoint, json=payload, headers=headers)

            resp_session_id = resp.headers.get("Mcp-Session-Id") or resp.headers.get("mcp-session-id")
            if resp_session_id:
                self.auth.set_session_id(vertical, resp_session_id)

            # Handle HTTP 401 once via refresh token
            if resp.status_code == 401 and attempt == 0:
                refreshed = await self.auth.refresh_access_token()
                if refreshed:
                    token = refreshed
                    attempt += 1
                    continue
                raise McpClientError("Swiggy MCP access token expired or unauthorized.")

            # Handle HTTP 429 with Retry-After
            if resp.status_code == 429:
                if attempt < max_retries:
                    retry_after = resp.headers.get("Retry-After", "1")
                    try:
                        wait_s = min(float(retry_after), 3.0)
                    except ValueError:
                        wait_s = 1.0
                    await asyncio.sleep(max(0.2, wait_s))
                    attempt += 1
                    continue
                raise McpClientError("Swiggy MCP rate limit (HTTP 429) exceeded.")

            if resp.status_code >= 400:
                raise McpClientError(f"Swiggy MCP HTTP {resp.status_code}: {resp.text[:240]}")

            if is_notification or not resp.text.strip():
                return {"result": {"ok": True}}

            data = _parse_streamable_http_body(resp.headers.get("content-type", ""), resp.text)
            err = data.get("error")
            if isinstance(err, dict):
                code = err.get("code")
                # Swiggy MCP surfaces expired/revoked tokens as JSON-RPC -32001 as well as HTTP 401
                if code == -32001 and attempt == 0:
                    refreshed = await self.auth.refresh_access_token()
                    if refreshed:
                        token = refreshed
                        attempt += 1
                        continue
                # JSON-RPC -32000 rate-limit / transient retry
                if code == -32000 and attempt < max_retries:
                    await asyncio.sleep(min(0.5 * (attempt + 1), 2.5))
                    attempt += 1
                    continue
                raise McpClientError(f"Swiggy MCP JSON-RPC error {code}: {err.get('message', 'unknown error')}")

            return data

    async def initialize(self, vertical: str) -> Optional[str]:
        if self.auth.get_session_id(vertical):
            return self.auth.get_session_id(vertical)
        await self._rpc_request(
            vertical,
            "initialize",
            {
                "protocolVersion": "2025-03-26",
                "capabilities": {},
                "clientInfo": {"name": "swiggy-campus-mode-iitkgp", "version": "1.0.0"},
            },
        )
        try:
            await self._rpc_request(vertical, "notifications/initialized", {}, is_notification=True, max_retries=0)
        except Exception:
            pass
        return self.auth.get_session_id(vertical)

    async def list_tools(self, vertical: str) -> List[Dict[str, Any]]:
        await self.initialize(vertical)
        data = await self._rpc_request(vertical, "tools/list", {})
        tools = data.get("result", {}).get("tools", [])
        formatted: List[Dict[str, Any]] = []
        for tool in tools:
            name = tool.get("name", "")
            formatted.append(
                {
                    "vertical": vertical,
                    "name": name,
                    "description": tool.get("description", ""),
                    "blocked": name.strip().lower() in BLOCKED_TOOLS,
                }
            )
        return formatted

    async def call_tool(
        self,
        vertical: str,
        tool_name: str,
        arguments: Optional[Dict[str, Any]] = None,
    ) -> Any:
        # HARD SAFETY GUARD checked before anything else (even if unauthenticated!)
        self.assert_tool_allowed(tool_name)

        await self.initialize(vertical)
        data = await self._rpc_request(
            vertical,
            "tools/call",
            {"name": tool_name, "arguments": arguments or {}},
        )
        return _extract_mcp_text_payload(data.get("result", {}))

    async def resolve_address_id(self, vertical: str, explicit_address_id: Optional[str] = None) -> Optional[str]:
        if explicit_address_id:
            return explicit_address_id
        cached = self._address_cache.get(vertical)
        if cached and time.time() - cached[0] < 300:
            return cached[1]
        try:
            addr_data = await self.call_tool(vertical, "get_addresses", {})
            addr_id = _find_first_address_id(addr_data)
            if addr_id:
                self._address_cache[vertical] = (time.time(), addr_id)
            return addr_id
        except Exception:
            return None

    def get_cached_menu(self, restaurant_id: str, query: str = "") -> Optional[Dict[str, Any]]:
        key = (restaurant_id, query.strip().lower())
        entry = self._menu_cache.get(key)
        if entry and time.time() - entry[0] < self.menu_cache_ttl_secs:
            return entry[1]
        return None

    def set_cached_menu(self, restaurant_id: str, query: str, payload: Dict[str, Any]) -> None:
        key = (restaurant_id, query.strip().lower())
        self._menu_cache[key] = (time.time(), payload)

    def get_preview_cart(self) -> Dict[str, Any]:
        subtotal = sum(int(i.get("price_inr", 0)) * int(i.get("quantity", 1)) for i in self._preview_cart)
        return {
            "items": list(self._preview_cart),
            "subtotal_inr": subtotal,
            "can_place_real_order": False,
            "safety_note": "Checkout hard-blocked in prototype (Swiggy MCP COD orders are non-cancellable).",
        }

    def mutate_preview_cart(self, payload: CartMutationRequest) -> Dict[str, Any]:
        if payload.action == "clear":
            self._preview_cart.clear()
        elif payload.action in ("add", "update") and payload.item_id:
            qty = max(0, payload.quantity)
            existing = next((x for x in self._preview_cart if x["item_id"] == payload.item_id), None)
            if qty == 0 and existing:
                self._preview_cart.remove(existing)
            elif existing:
                existing["quantity"] = existing["quantity"] + qty if payload.action == "add" else qty
            elif qty > 0:
                self._preview_cart.append(
                    {
                        "item_id": payload.item_id,
                        "name": payload.item_name or payload.item_id,
                        "quantity": qty,
                        "price_inr": payload.price_inr or 150,
                        "restaurant_name": payload.restaurant_id or "Swiggy Partner",
                    }
                )
        return self.get_preview_cart()


def _find_first_address_id(raw: Any) -> Optional[str]:
    if isinstance(raw, dict):
        for key in ("addressId", "address_id", "id"):
            val = raw.get(key)
            if isinstance(val, (str, int)) and str(val).strip():
                return str(val)
        for val in raw.values():
            found = _find_first_address_id(val)
            if found:
                return found
    elif isinstance(raw, list):
        for item in raw:
            found = _find_first_address_id(item)
            if found:
                return found
    return None


def _normalize_live_restaurants(raw: Any) -> List[Dict[str, Any]]:
    candidates: List[Dict[str, Any]] = []
    if isinstance(raw, list):
        candidates = [x for x in raw if isinstance(x, dict)]
    elif isinstance(raw, dict):
        for key in ("restaurants", "data", "items", "results"):
            val = raw.get(key)
            if isinstance(val, list):
                candidates = [x for x in val if isinstance(x, dict)]
                break
            if isinstance(val, dict):
                nested = _normalize_live_restaurants(val)
                if nested:
                    return nested

    normalized: List[Dict[str, Any]] = []
    for idx, item in enumerate(candidates[:10]):
        info = item.get("info") if isinstance(item.get("info"), dict) else item
        cuisines = info.get("cuisines") or info.get("cuisine") or "Multi-cuisine"
        if isinstance(cuisines, list):
            cuisines = ", ".join(str(c) for c in cuisines[:3])
        sla = info.get("sla") if isinstance(info.get("sla"), dict) else {}
        eta = sla.get("deliveryTime") or info.get("deliveryTime") or info.get("eta_mins") or 40
        normalized.append(
            {
                "id": str(info.get("id") or info.get("restaurantId") or f"live-rest-{idx}"),
                "name": str(info.get("name") or info.get("restaurantName") or "Swiggy Restaurant"),
                "cuisine": str(cuisines),
                "rating": float(info.get("avgRating") or info.get("rating") or 4.2),
                "eta_mins": int(eta) if str(eta).isdigit() else 40,
                "cost_for_two_inr": _parse_rupee_int(info.get("costForTwo") or info.get("cost_for_two_inr"), 400),
                "distance_km": float(sla.get("lastMileTravel") or info.get("distance_km") or 5.0),
                "is_open": bool(info.get("isOpen", True)),
                "raw": item,
            }
        )
    return normalized


def _normalize_live_menu(raw: Any) -> List[Dict[str, Any]]:
    items: List[Dict[str, Any]] = []

    def walk(node: Any) -> None:
        if len(items) >= 20:
            return
        if isinstance(node, list):
            for child in node:
                walk(child)
        elif isinstance(node, dict):
            if "name" in node and ("price" in node or "defaultPrice" in node or "price_inr" in node):
                raw_price = node.get("price_inr")
                if raw_price is None:
                    p = node.get("price") or node.get("defaultPrice") or 15000
                    try:
                        p_num = float(p)
                        raw_price = int(round(p_num / 100.0)) if p_num > 1000 else int(round(p_num))
                    except (TypeError, ValueError):
                        raw_price = 150
                items.append(
                    {
                        "id": str(node.get("id") or node.get("itemId") or f"item-{len(items)+1}"),
                        "name": str(node.get("name")),
                        "price_inr": int(raw_price),
                        "is_veg": bool(node.get("isVeg", node.get("is_veg", True))),
                        "description": str(node.get("description") or ""),
                    }
                )
                return
            for val in node.values():
                if isinstance(val, (dict, list)):
                    walk(val)

    walk(raw)
    return items


def _normalize_live_im_products(raw: Any) -> List[Dict[str, Any]]:
    products: List[Dict[str, Any]] = []

    def walk(node: Any) -> None:
        if len(products) >= 12:
            return
        if isinstance(node, list):
            for child in node:
                walk(child)
        elif isinstance(node, dict):
            title = node.get("display_name") or node.get("name") or node.get("product_name")
            price = node.get("offer_price") or node.get("price") or node.get("mrp")
            if title and price is not None:
                products.append(
                    {
                        "id": str(node.get("spin") or node.get("product_id") or node.get("id") or f"im-{len(products)+1}"),
                        "name": str(title),
                        "category": str(node.get("category") or "Instamart"),
                        "price_inr": _parse_rupee_int(price, 50),
                        "weight_label": str(node.get("quantity") or node.get("weight") or "1 pack"),
                        "badge": "Live Instamart",
                        "source": "live_swiggy_mcp",
                    }
                )
                return
            for val in node.values():
                if isinstance(val, (dict, list)):
                    walk(val)

    walk(raw)
    return products


def _parse_rupee_int(value: Any, default: int) -> int:
    if isinstance(value, (int, float)):
        return int(round(value))
    if isinstance(value, str):
        digits = "".join(ch for ch in value if ch.isdigit())
        if digits:
            return int(digits)
    return default


mcp_client = SwiggyMcpClient()
router = APIRouter(prefix="/api/mcp", tags=["Swiggy MCP Proxy"])


class FoodSearchRequest(BaseModel):
    query: str = Field(default="pizza")
    address_id: Optional[str] = None
    lat: Optional[float] = 22.3149
    lng: Optional[float] = 87.3105


class FoodMenuRequest(BaseModel):
    restaurant_id: str
    query: Optional[str] = None
    address_id: Optional[str] = None


class CartMutationRequest(BaseModel):
    action: Literal["add", "update", "clear", "preview"] = "preview"
    restaurant_id: Optional[str] = None
    item_id: Optional[str] = None
    item_name: Optional[str] = None
    quantity: int = 1
    price_inr: Optional[int] = None
    address_id: Optional[str] = None


class InstamartSearchRequest(BaseModel):
    query: str = Field(default="cold drink snacks")
    address_id: Optional[str] = None


@router.get("/tools")
async def mcp_list_tools(vertical: Literal["food", "im", "dineout", "all"] = Query(default="all")) -> Dict[str, Any]:
    started = time.perf_counter()
    verticals = ["food", "im", "dineout"] if vertical == "all" else [vertical]

    if mcp_client.auth.is_authenticated():
        try:
            all_tools: List[Dict[str, Any]] = []
            for v in verticals:
                all_tools.extend(await mcp_client.list_tools(v))
            return {
                "source": "live_swiggy_mcp",
                "is_live": True,
                "tools": all_tools,
                "blocked_tools": sorted(BLOCKED_TOOLS),
                "latency_ms": round((time.perf_counter() - started) * 1000, 1),
            }
        except Exception as exc:
            fallback_note = f"Live MCP tools/list unavailable ({exc}); showing verified Swiggy MCP manifest catalog."
    else:
        fallback_note = "Connect Swiggy MCP OAuth for live server introspection; showing verified Swiggy MCP catalog."

    fallback_tools: List[Dict[str, Any]] = []
    for v in verticals:
        for item in KNOWN_MCP_TOOL_CATALOG[v]:
            fallback_tools.append(
                {
                    "vertical": v,
                    "name": item["name"],
                    "description": item["description"],
                    "blocked": item["name"] in BLOCKED_TOOLS,
                }
            )
    return {
        "source": "campus_fallback",
        "is_live": False,
        "tools": fallback_tools,
        "blocked_tools": sorted(BLOCKED_TOOLS),
        "latency_ms": round((time.perf_counter() - started) * 1000, 1),
        "note": fallback_note,
    }


@router.post("/food/search")
async def mcp_food_search(payload: FoodSearchRequest) -> Dict[str, Any]:
    started = time.perf_counter()
    if mcp_client.auth.is_authenticated():
        try:
            address_id = await mcp_client.resolve_address_id("food", payload.address_id)
            args: Dict[str, Any] = {"query": payload.query}
            if address_id:
                args["addressId"] = address_id
            raw = await mcp_client.call_tool("food", "search_restaurants", args)
            restaurants = _normalize_live_restaurants(raw)
            return {
                "source": "live_swiggy_mcp",
                "is_live": True,
                "vertical": "food",
                "tool_name": "search_restaurants",
                "latency_ms": round((time.perf_counter() - started) * 1000, 1),
                "safety_blocked_tools": sorted(BLOCKED_TOOLS),
                "data": {"restaurants": restaurants, "raw": raw},
            }
        except Exception as exc:
            note = f"Live Swiggy MCP call fell back gracefully: {exc}"
    else:
        note = "Swiggy MCP not authenticated yet — showing IIT KGP / Kharagpur-Medinipur fallback restaurants."

    q = payload.query.strip().lower()
    matched = [
        r
        for r in FALLBACK_FOOD_RESTAURANTS
        if not q or q in r["name"].lower() or q in r["cuisine"].lower()
    ] or FALLBACK_FOOD_RESTAURANTS
    return {
        "source": "campus_fallback",
        "is_live": False,
        "vertical": "food",
        "tool_name": "search_restaurants",
        "latency_ms": round((time.perf_counter() - started) * 1000, 1),
        "safety_blocked_tools": sorted(BLOCKED_TOOLS),
        "data": {"restaurants": matched},
        "note": note,
    }


@router.post("/food/menu")
async def mcp_food_menu(payload: FoodMenuRequest) -> Dict[str, Any]:
    started = time.perf_counter()
    cached = mcp_client.get_cached_menu(payload.restaurant_id, payload.query or "")
    if cached:
        return {
            **cached,
            "latency_ms": round((time.perf_counter() - started) * 1000, 1),
            "data": {**cached["data"], "cached": True},
        }

    if mcp_client.auth.is_authenticated():
        try:
            address_id = await mcp_client.resolve_address_id("food", payload.address_id)
            tool_name = "search_menu" if payload.query else "get_restaurant_menu"
            args: Dict[str, Any] = {"restaurantId": payload.restaurant_id}
            if payload.query:
                args["query"] = payload.query
            if address_id:
                args["addressId"] = address_id
            raw = await mcp_client.call_tool("food", tool_name, args)
            items = _normalize_live_menu(raw)
            response = {
                "source": "live_swiggy_mcp",
                "is_live": True,
                "vertical": "food",
                "tool_name": tool_name,
                "latency_ms": round((time.perf_counter() - started) * 1000, 1),
                "safety_blocked_tools": sorted(BLOCKED_TOOLS),
                "data": {"restaurant_id": payload.restaurant_id, "cached": False, "items": items, "raw": raw},
            }
            mcp_client.set_cached_menu(payload.restaurant_id, payload.query or "", response)
            return response
        except Exception as exc:
            note = f"Live menu call fell back gracefully: {exc}"
    else:
        note = "Swiggy MCP not authenticated — returning cached IIT KGP fallback menu."

    items = FALLBACK_MENUS.get(payload.restaurant_id) or next(iter(FALLBACK_MENUS.values()))
    if payload.query:
        q = payload.query.strip().lower()
        filtered = [i for i in items if q in i["name"].lower() or q in i.get("description", "").lower()]
        if filtered:
            items = filtered
    response = {
        "source": "campus_fallback",
        "is_live": False,
        "vertical": "food",
        "tool_name": "get_restaurant_menu",
        "latency_ms": round((time.perf_counter() - started) * 1000, 1),
        "safety_blocked_tools": sorted(BLOCKED_TOOLS),
        "data": {"restaurant_id": payload.restaurant_id, "cached": False, "items": items},
        "note": note,
    }
    mcp_client.set_cached_menu(payload.restaurant_id, payload.query or "", response)
    return response


@router.get("/food/cart")
async def mcp_get_food_cart() -> Dict[str, Any]:
    started = time.perf_counter()
    if mcp_client.auth.is_authenticated():
        try:
            raw = await mcp_client.call_tool("food", "get_food_cart", {})
            return {
                "source": "live_swiggy_mcp",
                "is_live": True,
                "vertical": "food",
                "tool_name": "get_food_cart",
                "latency_ms": round((time.perf_counter() - started) * 1000, 1),
                "safety_blocked_tools": sorted(BLOCKED_TOOLS),
                "data": {
                    **mcp_client.get_preview_cart(),
                    "raw": raw,
                },
            }
        except Exception as exc:
            note = f"Live cart read fell back gracefully: {exc}"
    else:
        note = "Swiggy MCP not authenticated — showing local prototype cart preview (real COD checkout blocked)."

    return {
        "source": "campus_fallback",
        "is_live": False,
        "vertical": "food",
        "tool_name": "get_food_cart",
        "latency_ms": round((time.perf_counter() - started) * 1000, 1),
        "safety_blocked_tools": sorted(BLOCKED_TOOLS),
        "data": mcp_client.get_preview_cart(),
        "note": note,
    }


@router.post("/food/cart")
async def mcp_mutate_food_cart(payload: CartMutationRequest) -> Dict[str, Any]:
    started = time.perf_counter()
    local_cart = mcp_client.mutate_preview_cart(payload)

    if mcp_client.auth.is_authenticated() and payload.action != "preview":
        try:
            if payload.action == "clear":
                raw = await mcp_client.call_tool("food", "clear_food_cart", {})
                tool_used = "clear_food_cart"
            else:
                address_id = await mcp_client.resolve_address_id("food", payload.address_id)
                args: Dict[str, Any] = {
                    "restaurantId": payload.restaurant_id or "",
                    "menuItemId": payload.item_id or "",
                    "quantity": payload.quantity,
                }
                if address_id:
                    args["addressId"] = address_id
                raw = await mcp_client.call_tool("food", "update_food_cart", args)
                tool_used = "update_food_cart"

            return {
                "source": "live_swiggy_mcp",
                "is_live": True,
                "vertical": "food",
                "tool_name": tool_used,
                "latency_ms": round((time.perf_counter() - started) * 1000, 1),
                "safety_blocked_tools": sorted(BLOCKED_TOOLS),
                "data": {**local_cart, "raw": raw},
            }
        except PermissionError as exc:
            raise HTTPException(status_code=403, detail=str(exc))
        except Exception as exc:
            note = f"Live cart update fell back to local preview: {exc}"
    else:
        note = "Safe prototype cart preview updated (real Swiggy COD checkout is hard-blocked)."

    return {
        "source": "campus_fallback",
        "is_live": False,
        "vertical": "food",
        "tool_name": "update_food_cart",
        "latency_ms": round((time.perf_counter() - started) * 1000, 1),
        "safety_blocked_tools": sorted(BLOCKED_TOOLS),
        "data": local_cart,
        "note": note,
    }


@router.post("/im/search")
async def mcp_instamart_search(payload: InstamartSearchRequest) -> Dict[str, Any]:
    started = time.perf_counter()
    if mcp_client.auth.is_authenticated():
        try:
            address_id = await mcp_client.resolve_address_id("im", payload.address_id)
            args: Dict[str, Any] = {"query": payload.query}
            if address_id:
                args["addressId"] = address_id
            raw = await mcp_client.call_tool("im", "search_products", args)
            products = _normalize_live_im_products(raw)
            return {
                "source": "live_swiggy_mcp",
                "is_live": True,
                "vertical": "im",
                "tool_name": "search_products",
                "latency_ms": round((time.perf_counter() - started) * 1000, 1),
                "safety_blocked_tools": sorted(BLOCKED_TOOLS),
                "data": {"products": products or FALLBACK_INSTAMART_PRODUCTS, "raw": raw},
            }
        except Exception as exc:
            note = f"Live Instamart MCP search fell back gracefully: {exc}"
    else:
        note = "Swiggy MCP not authenticated — showing curated IIT KGP Instamart wave add-ons."

    q = payload.query.strip().lower()
    matched = [
        p
        for p in FALLBACK_INSTAMART_PRODUCTS
        if not q or any(tok in p["name"].lower() or tok in p["category"].lower() for tok in q.split())
    ] or FALLBACK_INSTAMART_PRODUCTS
    return {
        "source": "campus_fallback",
        "is_live": False,
        "vertical": "im",
        "tool_name": "search_products",
        "latency_ms": round((time.perf_counter() - started) * 1000, 1),
        "safety_blocked_tools": sorted(BLOCKED_TOOLS),
        "data": {"products": matched},
        "note": note,
    }

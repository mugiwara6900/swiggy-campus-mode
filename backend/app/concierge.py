"""AI Campus Concierge powered by Gemini (google-genai) + Live Swiggy MCP + Campus Mode tools."""

from __future__ import annotations

import asyncio
import json
import re
import time
from typing import Any, Dict, List, Optional, Tuple

from fastapi import APIRouter
from google import genai
from google.genai import types

from app.campus.db import campus_db
from app.campus.express import estimate_thermal_arrival
from app.campus.models import ConciergeChatRequest
from app.config import settings
from app.mcp_client import (
    BLOCKED_TOOLS,
    FALLBACK_FOOD_RESTAURANTS,
    FALLBACK_INSTAMART_PRODUCTS,
    _normalize_live_im_products,
    _normalize_live_restaurants,
    mcp_client,
)

CANDIDATE_GEMINI_MODELS = [
    settings.gemini_model,
    "gemini-3.1-flash-lite",
    "gemini-3.5-flash",
    "gemini-3.5-flash-lite",
]

COD_BLOCK_PATTERNS = re.compile(
    r"\b(place\s+(?:[\w-]+\s+){0,4}order|place_food_order|checkout|confirm_order|confirm\s+(?:[\w-]+\s+){0,2}order|cod\s+(?:[\w-]+\s+)?order|pay\s+cash)\b",
    re.IGNORECASE,
)

SYSTEM_PROMPT = """You are the Swiggy Campus Mode AI Concierge for IIT Kharagpur (Team Sarvottam Munchies).
You help IIT KGP hostel students pick the best hot, on-time, budget-friendly food across:
1. Campus Express (fixed-time vented EPP hot-box waves from anchor town clusters: 1:00 PM Lunch OT Road 10.5 km @ 67.5°C, 8:00 PM Dinner Hall Pickup from Medinipur Bypass 14.5 km departing 7:36 PM @ 65.1°C vs 42.5°C cold solo, 10:30 PM Late Night Malancha 11.8 km @ 66.5°C).
2. Campus Eats (skip-the-queue pre-order at campus eateries like Tikka, Tech Market, PFC, Nescafe Nalanda, Heritage, Sahara, and Hall Night Canteens + Chhedi's Puri Gate).
3. Live Swiggy Food & Swiggy Instamart via Swiggy MCP tools (when authenticated, or transparently noted fallback).

RULES:
- ALWAYS call `search_swiggy_food`, `search_swiggy_instamart` (for ₹0-extra-fee same-wave chilled drinks/snacks), `get_express_waves`, `search_campus_eats`, and `estimate_hot_arrival` when comparing town food vs campus options so the student sees multi-vertical Swiggy MCP availability + Campus Express thermal advantage together.
- ALWAYS include delivery fee in budget arithmetic! Never tell a student an item fits their budget without adding the wave delivery fee.
- When the student has a ₹150 dinner budget for pizza by 8 PM, highlight the **Swiggy 99-Store / Campus Personal Margherita Pizza (₹129)** on the 8:00 PM Express Wave: joining moves the wave from 9→10 orders and retroactively drops the delivery fee to **₹15** (total **₹129 + ₹15 = ₹144 ≤ ₹150**, vs **₹178** cold solo at **42.5°C** — arriving piping hot at **65.1°C**!), AND also surface a concrete under-₹150 Campus Eats pickup option so they can compare cleanly.
- NEVER claim to place a real Swiggy COD order; checkout/place_food_order is hard-blocked for safety.
- Keep your final reply crisp, punchy, structured (3–5 sentences max), citing exact ₹ total-with-fee math, wave times, queue times saved, and arrival temperatures (°C).
"""


class GeminiRuntime:
    """Manages Gemini client initialization & cached health probe without leaking secrets."""

    def __init__(self) -> None:
        self._client: Optional[genai.Client] = None
        self._active_model: str = settings.gemini_model
        self._mode: str = "unconfigured"
        self._ready: bool = False
        self._note: str = "GEMINI_API_KEY not configured; using deterministic Campus Concierge fallback."
        self._checked: bool = False

    def _build_client(self, use_vertex: bool = False) -> genai.Client:
        if use_vertex:
            return genai.Client(vertexai=True, api_key=settings.gemini_api_key)
        return genai.Client(api_key=settings.gemini_api_key)

    def probe(self, force: bool = False) -> Dict[str, Any]:
        if self._checked and not force:
            return self.status()

        self._checked = True
        if not settings.has_gemini_key:
            self._ready = False
            self._mode = "fallback_only"
            self._note = "GEMINI_API_KEY missing in backend/.env; using deterministic Campus Concierge."
            return self.status()

        seen_models: List[str] = []
        for m in CANDIDATE_GEMINI_MODELS:
            if m and m not in seen_models:
                seen_models.append(m)

        # Prefer standard Google AI client first (verified working with AQ. key on gemini-3.1-flash-lite),
        # then try vertexai=True as backup.
        client_modes = [("google_ai_api", False), ("vertexai_express", True)]
        last_err = "No compatible Gemini model responded."

        for mode_label, use_vertex in client_modes:
            try:
                client = self._build_client(use_vertex=use_vertex)
            except Exception as exc:
                last_err = f"{mode_label} init error: {type(exc).__name__}"
                continue

            for model_name in seen_models:
                try:
                    resp = client.models.generate_content(
                        model=model_name,
                        contents="Reply with OK",
                        config=types.GenerateContentConfig(max_output_tokens=8),
                    )
                    if resp and (resp.text is not None):
                        self._client = client
                        self._active_model = model_name
                        self._mode = mode_label
                        self._ready = True
                        self._note = f"Gemini live ({mode_label} • {model_name})"
                        return self.status()
                except Exception as exc:
                    last_err = f"{mode_label}/{model_name}: {type(exc).__name__}"
                    continue

        self._client = None
        self._ready = False
        self._mode = "fallback_only"
        self._note = f"Gemini unavailable ({last_err}); clean intelligent fallback active."
        return self.status()

    @property
    def client(self) -> Optional[genai.Client]:
        if not self._checked:
            self.probe()
        return self._client

    @property
    def ready(self) -> bool:
        if not self._checked:
            self.probe()
        return self._ready

    @property
    def active_model(self) -> str:
        return self._active_model

    def status(self) -> Dict[str, Any]:
        return {
            "configured": settings.has_gemini_key,
            "ready": self._ready,
            "model": self._active_model,
            "mode": self._mode,
            "note": self._note,
        }


gemini_runtime = GeminiRuntime()


def _extract_budget_from_text(message: str, explicit_budget: Optional[int]) -> Optional[int]:
    if explicit_budget is not None:
        return explicit_budget
    match = re.search(r"(?:₹|rs\.?\s*|inr\s*|under\s*|budget\s*(?:of\s*)?|have\s*)(\d{2,4})", message, re.IGNORECASE)
    if match:
        val = int(match.group(1))
        if 30 <= val <= 5000:
            return val
    return None


def _detect_veg_intent(message: str, explicit_veg: bool) -> bool:
    if explicit_veg:
        return True
    lower = message.lower()
    return bool(re.search(r"\b(veg|vegetarian|pure veg|paneer)\b", lower)) and "non-veg" not in lower


def _detect_protein_intent(message: str) -> bool:
    return bool(re.search(r"\b(protein|gym|healthy|egg|chicken|soya|workout)\b", message, re.IGNORECASE))


class ConciergeToolExecutor:
    """Executes real Swiggy MCP + Campus Mode tools and records structured tool_trace + candidates."""

    def __init__(self, hall_id: str, time_slot: str, budget_inr: Optional[int], veg_only: bool) -> None:
        self.hall_id = hall_id.lower()
        self.time_slot = time_slot
        self.budget_inr = budget_inr
        self.veg_only = veg_only
        self.tool_trace: List[Dict[str, Any]] = []
        self.recommendations: List[Dict[str, Any]] = []
        self.cart_preview: Optional[Dict[str, Any]] = None
        self.used_live_mcp: bool = False

    def _add_trace(
        self,
        *,
        server: str,
        tool_name: str,
        source: str,
        status: str,
        latency_ms: float,
        args_summary: str,
        result_preview: str,
    ) -> None:
        self.tool_trace.append(
            {
                "step": len(self.tool_trace) + 1,
                "server": server,
                "tool_name": tool_name,
                "source": source,
                "status": status,
                "latency_ms": round(latency_ms, 1),
                "args_summary": args_summary,
                "result_preview": result_preview[:240],
            }
        )

    def _add_rec_unique(self, rec: Dict[str, Any]) -> None:
        if any(r["id"] == rec["id"] for r in self.recommendations):
            return
        self.recommendations.append(rec)

    def record_cod_block(self, user_prompt: str) -> Dict[str, Any]:
        if any(t["status"] == "blocked" and t["tool_name"] == "place_food_order" for t in self.tool_trace):
            return {"blocked": True, "blocked_tools": sorted(BLOCKED_TOOLS)}
        started = time.perf_counter()
        try:
            mcp_client.assert_tool_allowed("place_food_order")
        except PermissionError as exc:
            msg = str(exc)
        else:
            msg = "COD order blocked."
        self._add_trace(
            server="mcp.swiggy.com/food",
            tool_name="place_food_order",
            source="campus_mode_sim",
            status="blocked",
            latency_ms=(time.perf_counter() - started) * 1000,
            args_summary=f"blocked_tools={sorted(BLOCKED_TOOLS)}",
            result_preview=msg,
        )
        return {"blocked": True, "reason": msg, "blocked_tools": sorted(BLOCKED_TOOLS)}

    async def search_campus_eats(
        self,
        query: str = "",
        time_slot: Optional[str] = None,
        max_price_inr: Optional[int] = None,
        veg_only: Optional[bool] = None,
    ) -> Dict[str, Any]:
        started = time.perf_counter()
        slot = time_slot or self.time_slot
        budget = max_price_inr if max_price_inr is not None else self.budget_inr
        veg = self.veg_only if veg_only is None else veg_only

        outlets = campus_db.list_campus_eats(time_slot=slot, hall_id=self.hall_id)
        if not outlets:
            outlets = campus_db.list_campus_eats(time_slot=None, hall_id=self.hall_id)

        q_tokens = [t for t in re.findall(r"[a-z0-9]+", query.lower()) if len(t) > 2 and t not in {"for", "the", "with", "under", "near", "hall", "dinner", "lunch", "food"}]
        want_protein = _detect_protein_intent(query)

        scored: List[Tuple[float, Dict[str, Any], Dict[str, Any]]] = []
        for outlet in outlets:
            for item in outlet["menu"]:
                if veg and not item["is_veg"]:
                    continue
                if budget is not None and item["price_inr"] > budget:
                    continue
                score = 10.0 + outlet["rating"] + (outlet["time_saved_mins"] * 0.15)
                if item["popular"]:
                    score += 3.0
                if want_protein:
                    score += item["protein_g"] * 0.6
                text_blob = f"{outlet['name']} {outlet['category']} {item['name']} {item['tag']}".lower()
                for tok in q_tokens:
                    if tok in text_blob:
                        score += 6.0
                if outlet["hall_id"] == self.hall_id:
                    score += 4.0
                scored.append((score, outlet, item))

        # If strict budget filtered everything out, return cheapest items
        if not scored:
            for outlet in outlets:
                for item in outlet["menu"]:
                    if veg and not item["is_veg"]:
                        continue
                    scored.append((-item["price_inr"], outlet, item))

        scored.sort(key=lambda x: x[0], reverse=True)
        top = scored[:3]
        summary_items = []
        for _, outlet, item in top:
            summary_items.append(
                {
                    "outlet_id": outlet["id"],
                    "outlet_name": outlet["name"],
                    "item_id": item["id"],
                    "item_name": item["name"],
                    "price_inr": item["price_inr"],
                    "is_veg": item["is_veg"],
                    "protein_g": item["protein_g"],
                    "preorder_pickup_mins": outlet["preorder_pickup_mins"],
                    "walk_in_queue_mins": outlet["walk_in_queue_mins"],
                    "time_saved_mins": outlet["time_saved_mins"],
                }
            )
            self._add_rec_unique(
                {
                    "id": f"rec-eats-{item['id']}",
                    "title": item["name"],
                    "subtitle": f"{outlet['name']} • {outlet['location_label']}",
                    "channel": "campus_eats",
                    "source": "campus_mode_sim",
                    "price_inr": item["price_inr"],
                    "delivery_fee_inr": 0,
                    "eta_label": f"{outlet['preorder_pickup_mins']}m pre-order (save {outlet['time_saved_mins']}m queue)",
                    "temp_label": "72°C Fresh Counter Pickup",
                    "why_this": f"₹{item['price_inr']} • ₹0 pickup fee • {item['protein_g']}g protein • skips {outlet['walk_in_queue_mins']}m walk-in queue",
                    "wave_id": None,
                    "outlet_id": outlet["id"],
                    "restaurant_id": None,
                    "item_id": item["id"],
                    "item_name": item["name"],
                    "action_label": "Pre-Order Pickup (₹0 Fee)",
                }
            )

        elapsed = (time.perf_counter() - started) * 1000
        preview = (
            f"Found {len(top)} Campus Eats matches for {slot} slot: "
            + ", ".join(f"{x['item_name']} (₹{x['price_inr']} @ {x['outlet_name']})" for x in summary_items)
        )
        self._add_trace(
            server="campus_eats",
            tool_name="search_campus_eats",
            source="campus_mode_sim",
            status="ok",
            latency_ms=elapsed,
            args_summary=f"slot={slot}, max_price={budget}, veg={veg}",
            result_preview=preview,
        )
        return {"slot": slot, "matches": summary_items}

    async def get_express_waves(self, query: str = "", time_slot: Optional[str] = None) -> Dict[str, Any]:
        started = time.perf_counter()
        slot = time_slot or self.time_slot
        waves = campus_db.list_express_waves(hall_id=self.hall_id, time_slot=slot)
        q_lower = query.lower()

        chosen_wave = waves[0]
        if "pizza" in q_lower or "8 pm" in q_lower or "8pm" in q_lower or "medinipur" in q_lower or "dinner" in q_lower:
            for w in waves:
                if w["id"] == "wave-dinner-730pm":
                    chosen_wave = w
                    break
        elif "lunch" in q_lower or "1 pm" in q_lower or "kfc" in q_lower or "ot road" in q_lower:
            for w in waves:
                if w["id"] == "wave-lunch-1pm":
                    chosen_wave = w
                    break
        elif "10:30" in q_lower or "night" in q_lower or "burger" in q_lower or "ice cream" in q_lower:
            for w in waves:
                if w["id"] == "wave-night-1030pm":
                    chosen_wave = w
                    break

        best_rest = chosen_wave["restaurants"][0]
        best_item = best_rest["menu"][0]
        for rest in chosen_wave["restaurants"]:
            for item in rest["menu"]:
                if self.veg_only and not item["is_veg"]:
                    continue
                blob = f"{rest['name']} {rest['cuisine']} {item['name']}".lower()
                if ("pizza" in q_lower and "pizza" in blob) or ("biryani" in q_lower and "biryani" in blob) or ("burger" in q_lower and "burger" in blob):
                    best_rest = rest
                    best_item = item
                    if self.budget_inr is None or item["price_inr"] <= self.budget_inr + 50:
                        break
            else:
                continue
            break

        # Compute the effective post-join wave fee (joining at 9/15 immediately drops fee ₹25 -> ₹15!)
        effective_post_join_fee = (
            chosen_wave["next_tier_fee_inr"]
            if chosen_wave.get("orders_to_next_tier") == 1 and chosen_wave.get("next_tier_fee_inr") is not None
            else chosen_wave["current_fee_inr"]
        )

        # If budget is set (e.g. ₹150), prefer items that fit total = price + post-join wave fee <= budget!
        if self.budget_inr is not None:
            veg_filtered = [i for i in best_rest["menu"] if not self.veg_only or i["is_veg"]]
            if veg_filtered:
                fitting = [i for i in veg_filtered if i["price_inr"] + effective_post_join_fee <= self.budget_inr]
                if fitting:
                    # Pick the highest-value item that stays strictly within total budget (e.g., ₹129 + ₹15 = ₹144 <= ₹150)
                    best_item = max(fitting, key=lambda i: i["price_inr"])
                else:
                    best_item = min(veg_filtered, key=lambda i: i["price_inr"])

        total_with_wave_fee = best_item["price_inr"] + effective_post_join_fee
        solo_total_inr = best_item["price_inr"] + chosen_wave["solo_fee_inr"]
        fits_budget_str = (
            f"Total ₹{best_item['price_inr']} + ₹{effective_post_join_fee} wave fee = ₹{total_with_wave_fee} "
            f"(≤ ₹{self.budget_inr} budget! vs ₹{solo_total_inr} cold solo)"
            if self.budget_inr is not None and total_with_wave_fee <= self.budget_inr
            else (
                f"Wave at {chosen_wave['orders_joined']}/{chosen_wave['target_free_threshold']} orders "
                f"(₹{chosen_wave['current_fee_inr']} fee; {chosen_wave['orders_to_next_tier']} more drops to "
                f"₹{chosen_wave['next_tier_fee_inr'] if chosen_wave['next_tier_fee_inr'] is not None else 0}!)"
            )
        )

        self._add_rec_unique(
            {
                "id": f"rec-wave-{best_item['id']}",
                "title": best_item["name"],
                "subtitle": f"{best_rest['name']} • {chosen_wave['name']}",
                "channel": "campus_express",
                "source": "campus_mode_sim",
                "price_inr": best_item["price_inr"],
                "delivery_fee_inr": effective_post_join_fee,
                "eta_label": f"Depart {chosen_wave['depart_time']} → {chosen_wave['eta_campus_point']} Hall Drop",
                "temp_label": f"{chosen_wave['thermal']['express_arrival_c']}°C Hot-Box vs {chosen_wave['thermal']['solo_arrival_c']}°C Cold Solo",
                "why_this": fits_budget_str,
                "wave_id": chosen_wave["id"],
                "outlet_id": None,
                "restaurant_id": best_rest["id"],
                "item_id": best_item["id"],
                "item_name": best_item["name"],
                "action_label": f"Join {chosen_wave['eta_campus_point']} Wave",
            }
        )

        elapsed = (time.perf_counter() - started) * 1000
        preview = (
            f"{chosen_wave['name']} ({chosen_wave['cluster_name']}): {chosen_wave['orders_joined']} joined, "
            f"post-join fee ₹{effective_post_join_fee} (total ₹{total_with_wave_fee} vs ₹{solo_total_inr} solo), "
            f"depart {chosen_wave['depart_time']} → {chosen_wave['eta_campus_point']} "
            f"at {chosen_wave['thermal']['express_arrival_c']}°C"
        )
        self._add_trace(
            server="campus_express",
            tool_name="get_express_waves",
            source="campus_mode_sim",
            status="ok",
            latency_ms=elapsed,
            args_summary=f"hall_id={self.hall_id}, time_slot={slot}",
            result_preview=preview,
        )
        return {
            "recommended_wave": {
                "id": chosen_wave["id"],
                "name": chosen_wave["name"],
                "cluster_name": chosen_wave["cluster_name"],
                "orders_joined": chosen_wave["orders_joined"],
                "current_fee_inr": chosen_wave["current_fee_inr"],
                "effective_post_join_fee_inr": effective_post_join_fee,
                "next_tier_fee_inr": chosen_wave["next_tier_fee_inr"],
                "orders_to_next_tier": chosen_wave["orders_to_next_tier"],
                "depart_time": chosen_wave["depart_time"],
                "eta_campus_point": chosen_wave["eta_campus_point"],
                "express_arrival_c": chosen_wave["thermal"]["express_arrival_c"],
                "solo_arrival_c": chosen_wave["thermal"]["solo_arrival_c"],
                "featured_restaurant": best_rest["name"],
                "featured_item": best_item["name"],
                "featured_price_inr": best_item["price_inr"],
                "total_with_wave_fee_inr": total_with_wave_fee,
                "solo_total_inr": solo_total_inr,
            }
        }

    async def estimate_hot_arrival(self, express_post_cook_mins: int = 27, solo_transit_mins: int = 54) -> Dict[str, Any]:
        started = time.perf_counter()
        thermal = estimate_thermal_arrival(express_post_cook_mins, solo_transit_mins)
        elapsed = (time.perf_counter() - started) * 1000
        self._add_trace(
            server="campus_express",
            tool_name="estimate_hot_arrival",
            source="campus_mode_sim",
            status="ok",
            latency_ms=elapsed,
            args_summary=f"express={express_post_cook_mins}m, solo={solo_transit_mins}m",
            result_preview=(
                f"Hot-Box {thermal['express_arrival_c']}°C vs Solo {thermal['solo_arrival_c']}°C "
                f"(+{thermal['temp_advantage_c']}°C advantage; {thermal['guarantee_badge']})"
            ),
        )
        return thermal

    async def search_swiggy_food(self, query: str = "pizza") -> Dict[str, Any]:
        started = time.perf_counter()
        if mcp_client.auth.is_authenticated():
            try:
                address_id = await mcp_client.resolve_address_id("food")
                args: Dict[str, Any] = {"query": query}
                if address_id:
                    args["addressId"] = address_id
                raw = await mcp_client.call_tool("food", "search_restaurants", args)
                restaurants = _normalize_live_restaurants(raw)
                elapsed = (time.perf_counter() - started) * 1000
                self.used_live_mcp = True
                self._add_trace(
                    server="mcp.swiggy.com/food",
                    tool_name="search_restaurants",
                    source="live_swiggy_mcp",
                    status="ok",
                    latency_ms=elapsed,
                    args_summary=f"query='{query}'",
                    result_preview=f"LIVE MCP returned {len(restaurants)} restaurants: "
                    + ", ".join(r["name"] for r in restaurants[:3]),
                )
                if restaurants:
                    top = restaurants[0]
                    self._add_rec_unique(
                        {
                            "id": f"rec-mcp-{top['id']}",
                            "title": top["name"],
                            "subtitle": f"Live Swiggy Food MCP • {top['cuisine']}",
                            "channel": "swiggy_mcp_food",
                            "source": "live_swiggy_mcp",
                            "price_inr": max(149, top["cost_for_two_inr"] // 2),
                            "delivery_fee_inr": 49,
                            "eta_label": f"{top['eta_mins']}m solo Swiggy ETA",
                            "temp_label": "~42.5°C solo vs 65.1°C on Campus Express",
                            "why_this": f"Live Swiggy MCP match ({top['rating']}★) — join Express wave to cut fee & keep food hot",
                            "wave_id": "wave-dinner-730pm",
                            "outlet_id": None,
                            "restaurant_id": top["id"],
                            "item_id": None,
                            "item_name": top["name"],
                            "action_label": "Compare with Express Wave",
                        }
                    )
                return {"source": "live_swiggy_mcp", "restaurants": restaurants[:4]}
            except Exception as exc:
                err_msg = str(exc)
        else:
            err_msg = "Swiggy MCP OAuth not connected yet; using IIT KGP town fallback."

        q = query.strip().lower()
        matched = [
            r for r in FALLBACK_FOOD_RESTAURANTS if not q or q in r["name"].lower() or q in r["cuisine"].lower()
        ] or FALLBACK_FOOD_RESTAURANTS[:3]
        elapsed = (time.perf_counter() - started) * 1000
        self._add_trace(
            server="mcp.swiggy.com/food",
            tool_name="search_restaurants",
            source="campus_fallback",
            status="fallback",
            latency_ms=elapsed,
            args_summary=f"query='{query}'",
            result_preview=f"{err_msg} Fallback: " + ", ".join(r["name"] for r in matched[:2]),
        )
        return {"source": "campus_fallback", "restaurants": matched[:3], "note": err_msg}

    async def search_swiggy_instamart(self, query: str = "cold drink protein") -> Dict[str, Any]:
        started = time.perf_counter()
        if mcp_client.auth.is_authenticated():
            try:
                address_id = await mcp_client.resolve_address_id("im")
                args: Dict[str, Any] = {"query": query}
                if address_id:
                    args["addressId"] = address_id
                raw = await mcp_client.call_tool("im", "search_products", args)
                products = _normalize_live_im_products(raw)
                elapsed = (time.perf_counter() - started) * 1000
                self.used_live_mcp = True
                self._add_trace(
                    server="mcp.swiggy.com/im",
                    tool_name="search_products",
                    source="live_swiggy_mcp",
                    status="ok",
                    latency_ms=elapsed,
                    args_summary=f"query='{query}'",
                    result_preview=f"LIVE Instamart MCP returned {len(products)} items",
                )
                return {"source": "live_swiggy_mcp", "products": products[:4]}
            except Exception as exc:
                err_msg = str(exc)
        else:
            err_msg = "Swiggy Instamart MCP not connected; using curated wave add-ons."

        elapsed = (time.perf_counter() - started) * 1000
        self._add_trace(
            server="mcp.swiggy.com/im",
            tool_name="search_products",
            source="campus_fallback",
            status="fallback",
            latency_ms=elapsed,
            args_summary=f"query='{query}'",
            result_preview=f"{err_msg} Suggested: Coca-Cola 750ml (₹45), Amul High-Protein Lassi (₹35).",
        )
        return {"source": "campus_fallback", "products": FALLBACK_INSTAMART_PRODUCTS[:3]}

    async def add_to_cart_preview(
        self,
        channel: str = "campus_express",
        item_name: str = "Margherita Personal Pan Pizza",
        price_inr: int = 159,
        quantity: int = 1,
        delivery_fee_inr: int = 15,
    ) -> Dict[str, Any]:
        started = time.perf_counter()
        subtotal = int(price_inr) * max(1, int(quantity))
        fee = max(0, int(delivery_fee_inr))
        savings = max(0, 49 - fee) if channel == "campus_express" else 25
        self.cart_preview = {
            "channel": channel if channel in ("campus_express", "campus_eats", "swiggy_mcp_food") else "campus_express",
            "source": "campus_mode_sim",
            "items": [
                {
                    "item_id": f"preview-{re.sub(r'[^a-z0-9]+', '-', item_name.lower()).strip('-')}",
                    "name": item_name,
                    "quantity": max(1, int(quantity)),
                    "price_inr": int(price_inr),
                }
            ],
            "subtotal_inr": subtotal,
            "delivery_fee_inr": fee,
            "savings_inr": savings,
            "total_inr": subtotal + fee,
            "can_place_real_order": False,
            "safety_note": "Cart preview only — place_food_order/checkout/confirm_order are hard-blocked (COD safety).",
        }
        elapsed = (time.perf_counter() - started) * 1000
        self._add_trace(
            server="campus_express" if channel == "campus_express" else "campus_eats",
            tool_name="add_to_cart_preview",
            source="campus_mode_sim",
            status="ok",
            latency_ms=elapsed,
            args_summary=f"channel={channel}, item='{item_name}', qty={quantity}",
            result_preview=f"Preview ready: ₹{subtotal} + ₹{fee} fee = ₹{subtotal + fee} (saves ₹{savings}; real COD blocked)",
        )
        return self.cart_preview


async def _run_gemini_with_tools(
    req: ConciergeChatRequest,
    executor: ConciergeToolExecutor,
    budget_inr: Optional[int],
    veg_only: bool,
) -> Optional[str]:
    client = gemini_runtime.client
    if not client:
        return None

    # Tool schemas exposed to Gemini
    def search_campus_eats(query: str, max_price_inr: int = 0, veg: bool = False) -> str:
        """Search IIT KGP Campus Eats (daytime Tikka/Tech Market/PFC/Nalanda or nighttime Hall Night Canteens & Chhedi's)."""
        return ""

    def get_express_waves(query: str) -> str:
        """Get active IIT KGP Campus Express insulated hot-box waves from far-side town clusters (1 PM, 8 PM Hall Pickup, 10:30 PM)."""
        return ""

    def search_swiggy_food(query: str) -> str:
        """Search live Swiggy Food restaurants via Swiggy MCP (mcp.swiggy.com/food)."""
        return ""

    def search_swiggy_instamart(query: str) -> str:
        """Search chilled drinks, snacks, or high-protein add-ons via Swiggy Instamart MCP (mcp.swiggy.com/im)."""
        return ""

    def estimate_hot_arrival(express_post_cook_mins: int = 27, solo_transit_mins: int = 54) -> str:
        """Calculate food arrival temperature (°C) using Newton's law of cooling for Campus Express hot-box vs solo delivery."""
        return ""

    def add_to_cart_preview(
        channel: str,
        item_name: str,
        price_inr: int,
        quantity: int = 1,
        delivery_fee_inr: int = 15,
    ) -> str:
        """Build a safe prototype cart preview (never places a real COD order)."""
        return ""

    tool_declarations = [
        search_campus_eats,
        get_express_waves,
        search_swiggy_food,
        search_swiggy_instamart,
        estimate_hot_arrival,
        add_to_cart_preview,
    ]

    hall = campus_db.get_hall(req.hall_id) or campus_db.get_hall("lbs")
    hall_label = f"{hall['code']} ({hall['campus_point_name']})" if hall else req.hall_id.upper()

    user_context = (
        f"Student context: Hall={hall_label}, TimeSlot={req.time_slot}, "
        f"Budget={'₹' + str(budget_inr) if budget_inr else 'flexible'}, VegOnly={veg_only}.\n"
        f"User message: {req.message}"
    )

    contents: List[Any] = []
    for turn in req.history[-4:]:
        role = "user" if turn.role == "user" else "model"
        contents.append(types.Content(role=role, parts=[types.Part.from_text(text=turn.content)]))
    contents.append(types.Content(role="user", parts=[types.Part.from_text(text=user_context)]))

    config = types.GenerateContentConfig(
        system_instruction=SYSTEM_PROMPT,
        tools=tool_declarations,
        automatic_function_calling=types.AutomaticFunctionCallingConfig(disable=True),
        temperature=0.35,
    )

    for _round in range(3):
        try:
            response = await asyncio.to_thread(
                client.models.generate_content,
                model=gemini_runtime.active_model,
                contents=contents,
                config=config,
            )
        except Exception:
            return None

        fn_calls = response.function_calls or []
        if not fn_calls:
            text_out = (response.text or "").strip()
            return text_out or None

        if response.candidates and response.candidates[0].content:
            contents.append(response.candidates[0].content)

        response_parts: List[types.Part] = []
        for fc in fn_calls:
            fn_name = fc.name
            fn_args = dict(fc.args or {})
            if fn_name == "search_campus_eats":
                mp = fn_args.get("max_price_inr")
                out = await executor.search_campus_eats(
                    query=str(fn_args.get("query", req.message)),
                    max_price_inr=int(mp) if mp and int(mp) > 0 else budget_inr,
                    veg_only=bool(fn_args.get("veg", veg_only)),
                )
            elif fn_name == "get_express_waves":
                out = await executor.get_express_waves(query=str(fn_args.get("query", req.message)))
            elif fn_name == "search_swiggy_food":
                out = await executor.search_swiggy_food(query=str(fn_args.get("query", req.message)))
            elif fn_name == "search_swiggy_instamart":
                out = await executor.search_swiggy_instamart(query=str(fn_args.get("query", "drinks snacks")))
            elif fn_name == "estimate_hot_arrival":
                out = await executor.estimate_hot_arrival(
                    express_post_cook_mins=int(fn_args.get("express_post_cook_mins", 27)),
                    solo_transit_mins=int(fn_args.get("solo_transit_mins", 54)),
                )
            elif fn_name == "add_to_cart_preview":
                out = await executor.add_to_cart_preview(
                    channel=str(fn_args.get("channel", "campus_express")),
                    item_name=str(fn_args.get("item_name", "Campus Special")),
                    price_inr=int(fn_args.get("price_inr", 150)),
                    quantity=int(fn_args.get("quantity", 1)),
                    delivery_fee_inr=int(fn_args.get("delivery_fee_inr", 15)),
                )
            else:
                out = {"error": f"Unknown tool: {fn_name}"}

            response_parts.append(
                types.Part.from_function_response(name=fn_name, response={"result": json.dumps(out)})
            )

        contents.append(types.Content(role="user", parts=response_parts))

    return None


async def _run_deterministic_tools(
    req: ConciergeChatRequest,
    executor: ConciergeToolExecutor,
    budget_inr: Optional[int],
    veg_only: bool,
) -> str:
    """Guarantees rich multi-tool trace, recommendations, and reply even when Gemini is unavailable."""
    msg = req.message
    lower = msg.lower()

    if COD_BLOCK_PATTERNS.search(msg):
        executor.record_cod_block(msg)

    want_express = any(
        kw in lower
        for kw in ("pizza", "biryani", "kfc", "burger", "medinipur", "8 pm", "8pm", "wave", "express", "hot", "dinner", "ice cream")
    )
    want_im = any(kw in lower for kw in ("drink", "coke", "cola", "snack", "protein", "lassi", "red bull", "instamart"))

    search_q = "pizza" if "pizza" in lower else ("biryani" if "biryani" in lower else ("burger" if "burger" in lower else msg[:40]))

    if want_express or not any(k in lower for k in ("tikka", "nalanda", "night canteen", "chhedi")):
        await executor.search_swiggy_food(query=search_q)
        wave_res = await executor.get_express_waves(query=msg)
        await executor.estimate_hot_arrival(express_post_cook_mins=27, solo_transit_mins=54)
        # Always check Instamart same-wave add-ons for multi-vertical /food + /im orchestration proof
        await executor.search_swiggy_instamart(query="cold drink snacks" if not want_im else search_q)
    else:
        wave_res = await executor.get_express_waves(query=msg)
        if want_im:
            await executor.search_swiggy_instamart(query=search_q)

    eats_res = await executor.search_campus_eats(query=msg, max_price_inr=budget_inr, veg_only=veg_only)

    # Pick best cart preview item (strictly including wave delivery fee in budget arithmetic!)
    top_eats = (eats_res.get("matches") or [None])[0]
    wave_info = wave_res.get("recommended_wave", {})
    post_join_fee = int(wave_info.get("effective_post_join_fee_inr", wave_info.get("current_fee_inr", 15)))
    wave_total = int(wave_info.get("featured_price_inr", 999)) + post_join_fee
    if budget_inr is not None and wave_total > budget_inr and top_eats:
        await executor.add_to_cart_preview(
            channel="campus_eats",
            item_name=top_eats["item_name"],
            price_inr=top_eats["price_inr"],
            quantity=1,
            delivery_fee_inr=0,
        )
    elif wave_info:
        await executor.add_to_cart_preview(
            channel="campus_express",
            item_name=wave_info.get("featured_item", "Swiggy 99-Store / Campus Personal Margherita Pizza"),
            price_inr=int(wave_info.get("featured_price_inr", 129)),
            quantity=1,
            delivery_fee_inr=post_join_fee,
        )

    hall = campus_db.get_hall(req.hall_id) or campus_db.get_hall("lbs")
    hall_code = hall["code"] if hall else req.hall_id.upper()

    if COD_BLOCK_PATTERNS.search(msg):
        return (
            f"Safety Guard Active: `place_food_order`, `checkout`, and `confirm_order` are hard-blocked because "
            f"Swiggy MCP COD orders cannot be cancelled. I prepared a safe cart preview for {hall_code} Hall instead — "
            "click 'Join Wave' in Campus Express to run the simulated IIT KGP prototype flow with a verifiable 4-digit OTP!"
        )

    parts: List[str] = []
    if wave_info:
        next_fee = wave_info.get("next_tier_fee_inr")
        solo_total = int(wave_info.get("solo_total_inr", int(wave_info.get("featured_price_inr", 129)) + 49))
        drop_hint = (
            f"Joining moves the wave from {wave_info['orders_joined']}→{wave_info['orders_joined'] + 1} orders and "
            f"retroactively drops delivery fee to **₹{next_fee}** — total **₹{wave_info['featured_price_inr']} + ₹{next_fee} = ₹{wave_total}**"
            + (f" (fits under your **₹{budget_inr}** budget vs ₹{solo_total} cold solo!)" if budget_inr and wave_total <= budget_inr else f" (vs ₹{solo_total} cold solo!).")
            if wave_info.get("orders_to_next_tier") == 1 and next_fee is not None
            else f"Total with wave fee is **₹{wave_total}** (₹{wave_info['featured_price_inr']} + ₹{post_join_fee} fee vs ₹{solo_total} cold solo)."
        )
        parts.append(
            f"**Yes! {wave_info['name']} ({wave_info['featured_restaurant']}):** **{wave_info['featured_item']}** "
            f"is ₹{wave_info['featured_price_inr']}. {drop_hint} Departs {wave_info['depart_time']} → arrives {wave_info['eta_campus_point']} "
            f"at {hall_code} Campus Point piping hot at **{wave_info['express_arrival_c']}°C** (vs {wave_info['solo_arrival_c']}°C cold solo). "
            f"You can also bundle chilled drinks from Swiggy Instamart on the same rider at ₹0 extra fee."
        )
    if top_eats:
        budget_note = (
            f"Since your budget is ₹{budget_inr}, here is a strict under-₹{budget_inr} **Campus Eats** pickup option: "
            if budget_inr
            else "For faster **Campus Eats** counter pickup: "
        )
        parts.append(
            f"{budget_note}**{top_eats['item_name']}** at **{top_eats['outlet_name']}** for **₹{top_eats['price_inr']}** "
            f"(₹0 fee, ready in {top_eats['preorder_pickup_mins']}m — skips the {top_eats['walk_in_queue_mins']}m walk-in queue)."
        )
    return "\n\n".join(parts)


router = APIRouter(prefix="/api/concierge", tags=["AI Campus Concierge"])


@router.post("/chat")
async def concierge_chat(payload: ConciergeChatRequest) -> Dict[str, Any]:
    budget_inr = _extract_budget_from_text(payload.message, payload.budget_inr)
    veg_only = _detect_veg_intent(payload.message, payload.veg_only)

    executor = ConciergeToolExecutor(
        hall_id=payload.hall_id,
        time_slot=payload.time_slot,
        budget_inr=budget_inr,
        veg_only=veg_only,
    )

    # Always log hard COD safety guard if user requests real COD checkout
    cod_requested = bool(COD_BLOCK_PATTERNS.search(payload.message))
    if cod_requested:
        executor.record_cod_block(payload.message)

    gemini_reply: Optional[str] = None
    used_gemini = False
    if gemini_runtime.ready and not cod_requested:
        gemini_reply = await _run_gemini_with_tools(payload, executor, budget_inr, veg_only)
        if gemini_reply:
            used_gemini = True

    # Ensure we always have comparative tools & recommendations (especially Campus Eats fallback under tight budget)
    if not executor.tool_trace or not executor.recommendations:
        fallback_reply = await _run_deterministic_tools(payload, executor, budget_inr, veg_only)
        reply = gemini_reply or fallback_reply
    else:
        # Ensure Swiggy MCP food & Instamart checks appear in X-Ray tool trace when comparing Express waves
        if not cod_requested and not any(t["server"] == "mcp.swiggy.com/food" for t in executor.tool_trace):
            q_hint = "pizza" if "pizza" in payload.message.lower() else ("biryani" if "biryani" in payload.message.lower() else payload.message[:36])
            await executor.search_swiggy_food(query=q_hint)
        if not cod_requested and not any(t["server"] == "mcp.swiggy.com/im" for t in executor.tool_trace):
            if any(k in payload.message.lower() for k in ("pizza", "dinner", "8 pm", "8pm", "wave", "express", "drink", "snack", "protein")):
                await executor.search_swiggy_instamart(query="cold drink snacks")
        # If tight budget (e.g., ₹150) and Campus Eats wasn't queried yet, also surface under-budget Campus Eats!
        if budget_inr is not None and not any(r["channel"] == "campus_eats" for r in executor.recommendations):
            await executor.search_campus_eats(query=payload.message, max_price_inr=budget_inr, veg_only=veg_only)
        if not executor.cart_preview and executor.recommendations:
            top = executor.recommendations[0]
            await executor.add_to_cart_preview(
                channel=top["channel"] if top["channel"] in ("campus_express", "campus_eats") else "campus_express",
                item_name=top["item_name"] or top["title"],
                price_inr=top["price_inr"],
                quantity=1,
                delivery_fee_inr=top["delivery_fee_inr"],
            )
        reply = gemini_reply or await _run_deterministic_tools(payload, executor, budget_inr, veg_only)

    if used_gemini:
        mode = "gemini_live_mcp" if executor.used_live_mcp else "gemini_campus_sim"
    else:
        mode = "fallback_live_mcp" if executor.used_live_mcp else "fallback_campus_sim"

    return {
        "reply": reply,
        "mode": mode,
        "recommendations": executor.recommendations[:4],
        "tool_trace": executor.tool_trace,
        "cart_preview": executor.cart_preview,
        "suggested_followups": [
            "I have ₹150 for dinner. Can I get pizza at my hall by 8 pm?",
            "40 min before lab near Nalanda, under ₹130 veg",
            "1 AM high-protein meal under ₹200 for LBS Hall",
            "Add chilled Coca-Cola from Instamart to the 8 PM wave",
        ],
    }

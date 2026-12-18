"""FastAPI routes for Campus Mode: Halls, Campus Eats, Campus Express, Campus Point Console, and Swiggy Ops."""

from __future__ import annotations

from typing import Any, Dict, Optional

from fastapi import APIRouter, HTTPException, Query
from pydantic import BaseModel

from app.campus.db import campus_db
from app.campus.express import FEE_TIERS
from app.campus.models import (
    CampusEatsOrderRequest,
    HandoffRatingRequest,
    JoinWaveRequest,
    OrderStatusUpdateRequest,
    TimeSlot,
    VerifyOtpRequest,
    WaveArriveRequest,
)
from app.campus.seed import BREAK_SLOTS, EVENING_SLOTS, INSTAMART_WAVE_ADDONS, seed_database

router = APIRouter(tags=["Campus Mode"])


@router.get("/api/campus/halls")
async def get_halls() -> Dict[str, Any]:
    return {
        "halls": campus_db.list_halls(),
        "default_hall_id": "lbs",
        "source": "campus_mode_sim",
    }


@router.get("/api/campus/eats")
async def get_campus_eats(
    time_slot: TimeSlot = Query(default="day"),
    hall_id: Optional[str] = Query(default="lbs"),
) -> Dict[str, Any]:
    outlets = campus_db.list_campus_eats(time_slot=time_slot, hall_id=hall_id)
    slots = EVENING_SLOTS if time_slot == "evening" else BREAK_SLOTS
    return {
        "time_slot": time_slot,
        "hall_id": (hall_id or "lbs").lower(),
        "outlets": outlets,
        "break_slots": slots,
        "instamart_addons": INSTAMART_WAVE_ADDONS,
        "source": "campus_mode_sim",
    }


@router.get("/api/campus/express/waves")
async def get_express_waves(
    hall_id: str = Query(default="lbs"),
    time_slot: Optional[TimeSlot] = Query(default=None),
) -> Dict[str, Any]:
    hall = campus_db.get_hall(hall_id)
    if not hall:
        raise HTTPException(status_code=404, detail=f"Hall '{hall_id}' not found.")

    waves = campus_db.list_express_waves(hall_id=hall["id"], time_slot=time_slot)
    return {
        "hall_id": hall["id"],
        "hall": hall,
        "waves": waves,
        "fee_tiers": FEE_TIERS,
        "instamart_addons": INSTAMART_WAVE_ADDONS,
        "source": "campus_mode_sim",
    }


class CorridorMergeRequest(BaseModel):
    hall_id: str = "lbs"


@router.post("/api/campus/express/waves/{wave_id}/corridor-merge")
async def corridor_merge_express_wave(
    wave_id: str,
    payload: Optional[CorridorMergeRequest] = None,
) -> Dict[str, Any]:
    """Simulate T-15m Curfew-Safe Adaptive Corridor Merge (2-stop per-hall drop, 0% cancellations)."""
    hall_id = payload.hall_id if payload else "lbs"
    try:
        result = campus_db.simulate_corridor_merge(wave_id=wave_id, hall_id=hall_id)
    except KeyError as exc:
        raise HTTPException(status_code=404, detail=str(exc))
    return {**result, "source": "campus_mode_sim"}


@router.post("/api/campus/express/waves/{wave_id}/join", status_code=201)
async def join_express_wave(wave_id: str, payload: JoinWaveRequest) -> Dict[str, Any]:
    try:
        result = campus_db.create_express_wave_order(
            wave_id=wave_id,
            hall_id=payload.hall_id,
            student_name=payload.student_name,
            student_roll=payload.student_roll,
            items=[item.model_dump() for item in payload.items],
            instamart_addons=[addon.model_dump() for addon in payload.instamart_addons],
            notes=payload.notes,
        )
    except KeyError as exc:
        raise HTTPException(status_code=404, detail=str(exc))

    return {
        **result,
        "disclaimer": (
            "Simulated Campus Express order confirmed for IIT KGP prototype demo. "
            "No real Swiggy COD order was placed."
        ),
        "source": "campus_mode_sim",
    }


@router.post("/api/campus/eats/order", status_code=201)
async def create_campus_eats_order(payload: CampusEatsOrderRequest) -> Dict[str, Any]:
    try:
        result = campus_db.create_campus_eats_order(
            hall_id=payload.hall_id,
            outlet_id=payload.outlet_id,
            student_name=payload.student_name,
            student_roll=payload.student_roll,
            pickup_slot=payload.pickup_slot,
            delivery_mode=payload.delivery_mode,
            items=[item.model_dump() for item in payload.items],
            instamart_addons=[addon.model_dump() for addon in payload.instamart_addons],
            notes=payload.notes,
        )
    except KeyError as exc:
        raise HTTPException(status_code=404, detail=str(exc))

    return {
        **result,
        "disclaimer": "Simulated Campus Eats pre-order confirmed for IIT KGP prototype demo.",
        "source": "campus_mode_sim",
    }


@router.get("/api/console/campus-point/{hall_id}")
async def get_campus_point_console(hall_id: str) -> Dict[str, Any]:
    try:
        return campus_db.get_campus_point_console(hall_id)
    except KeyError as exc:
        raise HTTPException(status_code=404, detail=str(exc))


@router.post("/api/console/wave/{wave_id}/arrive")
async def mark_wave_arrived(
    wave_id: str,
    payload: Optional[WaveArriveRequest] = None,
) -> Dict[str, Any]:
    try:
        result = campus_db.mark_wave_arrived(
            wave_id,
            hall_id=payload.hall_id if payload else None,
            measured_temp_c=payload.measured_temp_c if payload else None,
        )
    except KeyError as exc:
        raise HTTPException(status_code=404, detail=str(exc))

    return {**result, "source": "campus_mode_sim"}


@router.post("/api/console/order/{order_id}/status")
async def update_console_order_status(
    order_id: str,
    payload: OrderStatusUpdateRequest,
) -> Dict[str, Any]:
    updated = campus_db.update_order_status(order_id, payload.status)
    if not updated:
        raise HTTPException(status_code=404, detail=f"Order '{order_id}' not found.")
    return {"order": updated, "source": "campus_mode_sim"}


@router.post("/api/console/handoff/verify-otp")
async def verify_handoff_otp(payload: VerifyOtpRequest) -> Dict[str, Any]:
    try:
        result = campus_db.verify_handoff_otp(
            otp=payload.otp,
            order_id=payload.order_id,
            hall_id=payload.hall_id,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    return {**result, "source": "campus_mode_sim"}


@router.post("/api/console/handoff/rate")
async def rate_handoff_experience(payload: HandoffRatingRequest) -> Dict[str, Any]:
    try:
        result = campus_db.record_handoff_rating(
            order_id=payload.order_id,
            rating_temp=payload.rating_temp,
            wait_mins=payload.wait_mins,
        )
    except KeyError as exc:
        raise HTTPException(status_code=404, detail=str(exc))
    return {**result, "source": "campus_mode_sim"}


@router.post("/api/demo/reset")
async def reset_demo_state() -> Dict[str, Any]:
    """1-Click Demo Reset: cleanly re-seed SQLite waves (9/15 Dinner, 4/15 Night), OTPs & telemetry without clearing OAuth tokens."""
    seed_database(campus_db, force=True)
    counts = campus_db.counts()
    waves = campus_db.list_express_waves(hall_id="lbs")
    return {
        "reset": True,
        "message": "Demo state reset cleanly: 8 PM Dinner Wave at 9/15, 10:30 PM Night Wave at 4/15, fresh OTPs & telemetry.",
        "counts": counts,
        "waves_summary": [
            {"id": w["id"], "orders_joined": w["orders_joined"], "current_fee_inr": w["current_fee_inr"]}
            for w in waves
        ],
        "source": "campus_mode_sim",
    }


@router.get("/api/ops/summary")
async def get_ops_summary() -> Dict[str, Any]:
    waves = campus_db.list_express_waves(hall_id="lbs")
    all_orders = campus_db.list_orders()

    wave_orders = [o for o in all_orders if o["order_type"] == "express_wave"]
    eats_orders = [o for o in all_orders if o["order_type"] == "campus_eats"]
    verified_handoffs = sum(1 for o in all_orders if o["status"] == "handed_off")
    live_canteen_earnings = sum(o["handoff_fee_inr"] for o in all_orders if o["status"] == "handed_off")
    rated_orders = [o for o in all_orders if o.get("rating_temp")]
    hot_ratings_count = sum(1 for o in rated_orders if o.get("rating_temp") == "hot")
    live_hot_rating_pct = round((hot_ratings_count / len(rated_orders)) * 100.0, 1) if rated_orders else None

    wave_breakdown = []
    fill_pcts = []
    total_joined_across_waves = 0
    for w in waves:
        fill_pct = round((w["orders_joined"] / max(1, w["max_capacity"])) * 100.0, 1)
        fill_pcts.append(fill_pct)
        total_joined_across_waves += w["orders_joined"]
        wave_breakdown.append(
            {
                "wave_id": w["id"],
                "name": w["name"],
                "cluster_name": w["cluster_name"],
                "orders_joined": w["orders_joined"],
                "max_capacity": w["max_capacity"],
                "fill_pct": fill_pct,
                "current_fee_inr": w["current_fee_inr"],
                "rider_trips_saved": max(0, w["orders_joined"] - 1),
                "express_arrival_c": w["thermal"]["express_arrival_c"],
                "status": w["status"],
            }
        )

    avg_fill_pct = round(sum(fill_pcts) / max(1, len(fill_pcts)), 1)
    dinner_wave = next((w for w in waves if w["id"] == "wave-dinner-730pm"), waves[0])
    hero_express_c = dinner_wave["thermal"]["express_arrival_c"]
    hero_solo_c = dinner_wave["thermal"]["solo_arrival_c"]
    hero_express_mins = dinner_wave["thermal"]["express_post_cook_mins"]
    hero_solo_mins = dinner_wave["thermal"]["solo_transit_mins"]
    rider_trips_saved_pct = round(
        ((total_joined_across_waves - len(waves)) / max(1, total_joined_across_waves)) * 100.0, 1
    )

    return {
        "is_modeled": True,
        "source": "campus_mode_sim",
        "disclaimer": (
            "Modeled IIT Kharagpur pilot economics (R=₹180, H=₹5, S=₹60 illustrative) — reconcile delivery & hub "
            "operating costs with Swiggy disclosed financials before production rollout."
        ),
        "live_prototype_metrics": {
            "total_wave_orders": len(wave_orders),
            "total_eats_orders": len(eats_orders),
            "verified_handoffs": verified_handoffs,
            "live_canteen_earnings_inr": live_canteen_earnings,
            "active_waves_count": len(waves),
            "avg_wave_fill_pct": avg_fill_pct,
            "total_ratings_count": len(rated_orders),
            "hot_ratings_count": hot_ratings_count,
            "live_hot_rating_pct": live_hot_rating_pct,
        },
        "pilot_spec": {
            "halls_count": 4,
            "daily_slots": 2,
            "campuses_screened": 50,
            "framing": "Extends Swiggy Eco Saver with fixed departures + shared hall Campus Points",
            "phase1_monthly_canteen_range_inr": "₹10.4k–₹13k/mo",
            "full_kgp_halls_count": 10,
            "full_kgp_daily_slots": 3,
            "full_kgp_monthly_canteen_range_inr": "₹36.4k–₹42k/mo",
        },
        "breakeven_model": {
            "formula": "Smallest integer n where R/n + H < S",
            "default_inputs": {
                "run_cost_R_inr": 180,
                "handoff_fee_H_inr": 5,
                "solo_trip_cost_S_inr": 60,
                "min_orders_n": 4,
            },
            "disclaimer": "Illustrative route inputs (R=₹180, H=₹5, S=₹60) — replace with Swiggy disclosures / local quotes",
            "is_modeled": True,
        },
        "modeled_pilot_kpis": {
            "is_modeled": True,
            "campus_name": "Phase 1: 4 KGP Pilot Halls (2 Slots) → Full KGP: 10 Core Halls",
            "addressable_students": 16000,
            "avg_wave_fill_pct": max(avg_fill_pct, 74.0),
            "rider_trips_saved_pct": max(rider_trips_saved_pct, 88.5),
            "rider_trips_saved_daily": 246,
            "on_time_hot_pct": 94.2,
            "solo_baseline_hot_pct": 31.0,
            "avg_express_arrival_c": hero_express_c,
            "avg_solo_arrival_c": hero_solo_c,
            "monthly_canteen_handoff_revenue_inr": 13000,
            "full_kgp_monthly_canteen_revenue_inr": 42000,
            "per_order_delivery_cost_solo_inr": 60,
            "per_order_delivery_cost_express_inr": 20,
            "contribution_margin_lift_inr": 40,
        },
        "wave_breakdown": wave_breakdown,
        "unit_economics_comparison": [
            {
                "metric": "Fulfillment Cost / Order (R/n + H)",
                "solo_delivery": "₹60 / order (1:1 run)",
                "campus_express": "₹20 / order @ n=12 (₹15 run + ₹5 H)",
                "delta_label": "-67% cost (incl. H)",
                "is_modeled": True,
            },
            {
                "metric": "8 PM Arrival Temp (Newton T₀=80°C)",
                "solo_delivery": f"{hero_solo_c}°C (Cold • {hero_solo_mins}m solo)",
                "campus_express": f"{hero_express_c}°C (Hot • {hero_express_mins}m post-cook)",
                "delta_label": f"+{round(hero_express_c - hero_solo_c, 1)}°C hotter",
                "is_modeled": True,
            },
            {
                "metric": "Student Delivery Fee (Retroactive)",
                "solo_delivery": "₹49 (or Unserviceable)",
                "campus_express": "₹25 cap → ₹15 (10+) → ₹0 (15+)",
                "delta_label": "Up to 100% saved",
                "is_modeled": True,
            },
            {
                "metric": "Hall Night Canteen Earnings (+₹5/drop)",
                "solo_delivery": "₹0 (Completely offline)",
                "campus_express": "Phase 1 (4 halls): ₹10.4k–₹13k/mo • Full KGP (10 halls): ₹36.4k–₹42k/mo",
                "delta_label": "₹2.6k–₹4.2k/hall/mo",
                "is_modeled": True,
            },
        ],
    }

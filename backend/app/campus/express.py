"""Campus Express physics & economics: dynamic wave-fill fee drop, cook-to-depart schedule, and Newton cooling model."""

from __future__ import annotations

import math
from typing import Any, Dict, List, Optional

SOLO_FEE_INR = 49
PILOT_CAP_FEE_INR = 25
HOT_THRESHOLD_C = 60.0
DEFAULT_COOK_FINISH_C = 80.0
DEFAULT_AMBIENT_C = 24.0
K_INSULATED_HOT_BOX = 0.0115  # min^-1 for vented 55L EPP hot-box + batch mass retention
K_SOLO_BAG = 0.0205           # min^-1 for standard single-order delivery bag

FEE_TIERS: List[Dict[str, Any]] = [
    {"min_orders": 1, "fee_inr": 25, "label": "Pilot Cap (1–4 • Escrowed)"},
    {"min_orders": 5, "fee_inr": 25, "label": "Break-Even Hit (5–9)"},
    {"min_orders": 10, "fee_inr": 15, "label": "Campus Wave (10–14)"},
    {"min_orders": 15, "fee_inr": 0, "label": "FREE • Streak (15+)"},
]


def compute_wave_fee(orders_joined: int) -> Dict[str, Any]:
    """Compute retroactive wave-fill fee with ₹25 Pilot Cap: ₹25 (1–9) -> ₹15 (10–14) -> ₹0 FREE (15+)."""
    n = max(0, int(orders_joined))
    if n >= 15:
        current_fee = 0
        next_tier_fee: Optional[int] = None
        orders_to_next = 0
    elif n >= 10:
        current_fee = 15
        next_tier_fee = 0
        orders_to_next = 15 - n
    else:
        # Retroactive Final-Wave Pricing + ₹25 Pilot Launch Fee Cap (anti-sniping protection for Students #1–#4)
        current_fee = PILOT_CAP_FEE_INR
        next_tier_fee = 15
        orders_to_next = 10 - n

    return {
        "current_fee_inr": current_fee,
        "solo_fee_inr": SOLO_FEE_INR,
        "savings_per_student_inr": SOLO_FEE_INR - current_fee,
        "next_tier_fee_inr": next_tier_fee,
        "orders_to_next_tier": orders_to_next,
        "orders_to_free_delivery": max(0, 15 - n),
        "campus_streak_aligned": True,
    }


def newton_cooling_temp(
    minutes: float,
    *,
    t_initial_c: float = DEFAULT_COOK_FINISH_C,
    t_ambient_c: float = DEFAULT_AMBIENT_C,
    k_per_min: float = K_INSULATED_HOT_BOX,
) -> float:
    """Newton's Law of Cooling: T(t) = T_amb + (T_0 - T_amb) * exp(-k * t)."""
    elapsed = max(0.0, float(minutes))
    temp = t_ambient_c + (t_initial_c - t_ambient_c) * math.exp(-k_per_min * elapsed)
    return round(temp, 1)


def estimate_thermal_arrival(
    express_post_cook_mins: int,
    solo_transit_mins: int,
    *,
    cook_finish_c: float = DEFAULT_COOK_FINISH_C,
    ambient_c: float = DEFAULT_AMBIENT_C,
) -> Dict[str, Any]:
    """Compare insulated hot-box Express delivery vs standard solo delivery using Newton's law of cooling."""
    express_temp = newton_cooling_temp(
        express_post_cook_mins,
        t_initial_c=cook_finish_c,
        t_ambient_c=ambient_c,
        k_per_min=K_INSULATED_HOT_BOX,
    )
    solo_temp = newton_cooling_temp(
        solo_transit_mins,
        t_initial_c=cook_finish_c,
        t_ambient_c=ambient_c,
        k_per_min=K_SOLO_BAG,
    )
    advantage = round(express_temp - solo_temp, 1)
    guaranteed = express_temp >= HOT_THRESHOLD_C

    max_min = max(solo_transit_mins, 55)
    sample_minutes = sorted(set([0, 8, express_post_cook_mins, 25, 35, 45, solo_transit_mins, max_min]))
    curve = [
        {
            "minute": m,
            "express_c": newton_cooling_temp(
                min(m, express_post_cook_mins),
                t_initial_c=cook_finish_c,
                t_ambient_c=ambient_c,
                k_per_min=K_INSULATED_HOT_BOX,
            ),
            "solo_c": newton_cooling_temp(
                m,
                t_initial_c=cook_finish_c,
                t_ambient_c=ambient_c,
                k_per_min=K_SOLO_BAG,
            ),
        }
        for m in sample_minutes
    ]

    return {
        "cook_finish_c": cook_finish_c,
        "ambient_c": ambient_c,
        "express_post_cook_mins": express_post_cook_mins,
        "express_arrival_c": express_temp,
        "solo_transit_mins": solo_transit_mins,
        "solo_arrival_c": solo_temp,
        "temp_advantage_c": advantage,
        "hot_arrival_guaranteed": guaranteed,
        "guarantee_badge": (
            f"Hot-Arrival Guarantee (≥60°C • Est. {express_temp}°C)"
            if guaranteed
            else f"Warm Express Arrival (Est. {express_temp}°C)"
        ),
        "curve": curve,
    }


def build_wave_timeline(
    cutoff_time: str,
    cook_start_time: str,
    depart_time: str,
    eta_campus_point: str,
    status: str,
    campus_point_name: str,
) -> List[Dict[str, Any]]:
    """Build 4-stage cook-to-depart timeline reflecting current wave lifecycle status."""
    stage_states = {
        "open": ["active", "upcoming", "upcoming", "upcoming"],
        "locked": ["done", "active", "upcoming", "upcoming"],
        "dispatched": ["done", "done", "active", "upcoming"],
        "arrived": ["done", "done", "done", "active"],
    }.get(status, ["active", "upcoming", "upcoming", "upcoming"])

    return [
        {
            "step": 1,
            "label": "Order Cut-Off",
            "time_label": cutoff_time,
            "status": stage_states[0],
            "detail": "Students join shared cluster wave; delivery fee drops automatically as fill grows.",
        },
        {
            "step": 2,
            "label": "Cook-to-Depart Sync",
            "time_label": cook_start_time,
            "status": stage_states[1],
            "detail": "Partner kitchens start firing all wave orders in sync so food never sits idle.",
        },
        {
            "step": 3,
            "label": "Insulated Hot-Box Dispatch",
            "time_label": depart_time,
            "status": stage_states[2],
            "detail": "1 consolidated Swiggy Express rider loads thermal hot-box and departs nonstop for KGP.",
        },
        {
            "step": 4,
            "label": "Campus Point OTP Drop",
            "time_label": eta_campus_point,
            "status": stage_states[3],
            "detail": f"1-stop drop at {campus_point_name}; students collect hot parcels with 4-digit OTP.",
        },
    ]

"""Pydantic schemas aligned 1-to-1 with shared/api-contract.md."""

from __future__ import annotations

from typing import List, Literal, Optional
from pydantic import BaseModel, Field

DataSource = Literal["live_swiggy_mcp", "campus_mode_sim", "campus_fallback"]
TimeSlot = Literal["day", "evening", "night"]
WaveStatus = Literal["open", "locked", "dispatched", "arrived"]
OrderType = Literal["express_wave", "campus_eats"]
OrderStatus = Literal[
    "queued",
    "confirmed",
    "preparing",
    "ready_for_pickup",
    "dispatched",
    "arrived_at_hub",
    "handed_off",
    "cancelled",
]


class CartItemInput(BaseModel):
    item_id: str
    name: str
    quantity: int = Field(default=1, ge=1, le=20)
    price_inr: int = Field(ge=0)
    restaurant_name: Optional[str] = None
    is_veg: Optional[bool] = True


class JoinWaveRequest(BaseModel):
    hall_id: str = Field(default="lbs")
    student_name: str = Field(default="IIT KGP Student", min_length=1, max_length=80)
    student_roll: str = Field(default="22CS10042", max_length=32)
    items: List[CartItemInput] = Field(min_length=1)
    instamart_addons: List[CartItemInput] = Field(default_factory=list)
    notes: Optional[str] = Field(default=None, max_length=240)


class CampusEatsOrderRequest(BaseModel):
    hall_id: str = Field(default="lbs")
    outlet_id: str
    student_name: str = Field(default="IIT KGP Student", min_length=1, max_length=80)
    student_roll: str = Field(default="22CS10042", max_length=32)
    pickup_slot: Optional[str] = None
    delivery_mode: Literal["skip_queue_pickup", "cross_hall_drop"] = "skip_queue_pickup"
    items: List[CartItemInput] = Field(min_length=1)
    instamart_addons: List[CartItemInput] = Field(default_factory=list)
    notes: Optional[str] = Field(default=None, max_length=240)


class WaveArriveRequest(BaseModel):
    hall_id: Optional[str] = None
    measured_temp_c: Optional[float] = None


class OrderStatusUpdateRequest(BaseModel):
    status: OrderStatus


class VerifyOtpRequest(BaseModel):
    otp: str = Field(min_length=4, max_length=6)
    order_id: Optional[str] = None
    hall_id: Optional[str] = None


class HandoffRatingRequest(BaseModel):
    order_id: str
    rating_temp: Literal["hot", "warm", "cold"]
    wait_mins: Optional[int] = Field(default=2, ge=0, le=60)


class ConciergeHistoryTurn(BaseModel):
    role: Literal["user", "assistant"]
    content: str


class ConciergeChatRequest(BaseModel):
    message: str = Field(min_length=1, max_length=1000)
    hall_id: str = Field(default="lbs")
    time_slot: TimeSlot = Field(default="evening")
    budget_inr: Optional[int] = Field(default=None, ge=20, le=5000)
    veg_only: bool = False
    history: List[ConciergeHistoryTurn] = Field(default_factory=list)

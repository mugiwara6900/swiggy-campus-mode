"""SQLite persistence layer for Swiggy Campus Mode (IIT Kharagpur)."""

from __future__ import annotations

import json
import random
import sqlite3
import uuid
from contextlib import contextmanager
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict, Iterator, List, Optional

from app.campus.express import (
    build_wave_timeline,
    compute_wave_fee,
    estimate_thermal_arrival,
)
from app.config import settings


def utc_now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def generate_otp() -> str:
    return f"{random.randint(1000, 9999)}"


class CampusDatabase:
    """Lightweight SQLite repository supporting isolated DB paths for tests."""

    def __init__(self, db_path: Optional[Path] = None) -> None:
        self.db_path = Path(db_path) if db_path else settings.database_path

    @contextmanager
    def connect(self) -> Iterator[sqlite3.Connection]:
        self.db_path.parent.mkdir(parents=True, exist_ok=True)
        conn = sqlite3.connect(str(self.db_path), check_same_thread=False)
        conn.row_factory = sqlite3.Row
        try:
            yield conn
            conn.commit()
        finally:
            conn.close()

    def init_schema(self) -> None:
        with self.connect() as conn:
            conn.executescript(
                """
                CREATE TABLE IF NOT EXISTS halls (
                    id TEXT PRIMARY KEY,
                    code TEXT NOT NULL,
                    name TEXT NOT NULL,
                    campus_point_name TEXT NOT NULL,
                    lat REAL NOT NULL,
                    lng REAL NOT NULL,
                    handoff_fee_inr INTEGER NOT NULL DEFAULT 5,
                    active_students INTEGER NOT NULL DEFAULT 600,
                    distance_to_main_gate_km REAL NOT NULL DEFAULT 1.5,
                    night_canteen_open INTEGER NOT NULL DEFAULT 1
                );

                CREATE TABLE IF NOT EXISTS campus_outlets (
                    id TEXT PRIMARY KEY,
                    name TEXT NOT NULL,
                    category TEXT NOT NULL,
                    location_label TEXT NOT NULL,
                    hall_id TEXT,
                    open_hours TEXT NOT NULL,
                    time_slots_json TEXT NOT NULL,
                    walk_in_queue_mins INTEGER NOT NULL,
                    preorder_pickup_mins INTEGER NOT NULL,
                    rating REAL NOT NULL,
                    is_night_canteen INTEGER NOT NULL DEFAULT 0,
                    supports_cross_hall_drop INTEGER NOT NULL DEFAULT 1,
                    badge TEXT NOT NULL
                );

                CREATE TABLE IF NOT EXISTS express_waves (
                    id TEXT PRIMARY KEY,
                    name TEXT NOT NULL,
                    slot_key TEXT NOT NULL,
                    time_slot TEXT NOT NULL,
                    cluster_id TEXT NOT NULL,
                    cluster_name TEXT NOT NULL,
                    distance_km REAL NOT NULL,
                    cutoff_time TEXT NOT NULL,
                    cutoff_countdown_secs INTEGER NOT NULL,
                    cook_start_time TEXT NOT NULL,
                    depart_time TEXT NOT NULL,
                    eta_campus_point TEXT NOT NULL,
                    rider_name TEXT NOT NULL,
                    hot_box_id TEXT NOT NULL,
                    status TEXT NOT NULL DEFAULT 'open',
                    orders_joined INTEGER NOT NULL DEFAULT 0,
                    target_free_threshold INTEGER NOT NULL DEFAULT 15,
                    max_capacity INTEGER NOT NULL DEFAULT 15,
                    express_post_cook_mins INTEGER NOT NULL DEFAULT 18,
                    solo_transit_mins INTEGER NOT NULL DEFAULT 54,
                    arrived_at TEXT,
                    measured_temp_c REAL,
                    corridor_merged INTEGER NOT NULL DEFAULT 0,
                    corridor_partner_hall TEXT
                );

                CREATE TABLE IF NOT EXISTS express_restaurants (
                    id TEXT PRIMARY KEY,
                    wave_id TEXT NOT NULL,
                    cluster_id TEXT NOT NULL,
                    name TEXT NOT NULL,
                    cuisine TEXT NOT NULL,
                    rating REAL NOT NULL,
                    distance_km REAL NOT NULL,
                    solo_eta_mins INTEGER NOT NULL,
                    express_post_cook_mins INTEGER NOT NULL,
                    tags_json TEXT NOT NULL
                );

                CREATE TABLE IF NOT EXISTS menu_items (
                    id TEXT PRIMARY KEY,
                    parent_type TEXT NOT NULL,
                    parent_id TEXT NOT NULL,
                    name TEXT NOT NULL,
                    price_inr INTEGER NOT NULL,
                    is_veg INTEGER NOT NULL DEFAULT 1,
                    protein_g INTEGER NOT NULL DEFAULT 10,
                    calories INTEGER NOT NULL DEFAULT 320,
                    prep_mins INTEGER NOT NULL DEFAULT 6,
                    tag TEXT NOT NULL DEFAULT 'Popular',
                    popular INTEGER NOT NULL DEFAULT 1
                );

                CREATE TABLE IF NOT EXISTS orders (
                    id TEXT PRIMARY KEY,
                    order_type TEXT NOT NULL,
                    hall_id TEXT NOT NULL,
                    wave_id TEXT,
                    outlet_id TEXT,
                    outlet_name TEXT,
                    student_name TEXT NOT NULL,
                    student_roll TEXT NOT NULL,
                    items_json TEXT NOT NULL,
                    instamart_addons_json TEXT NOT NULL,
                    subtotal_inr INTEGER NOT NULL,
                    delivery_fee_inr INTEGER NOT NULL,
                    savings_inr INTEGER NOT NULL,
                    total_inr INTEGER NOT NULL,
                    pickup_slot TEXT,
                    delivery_mode TEXT NOT NULL,
                    pickup_otp TEXT NOT NULL,
                    status TEXT NOT NULL,
                    estimated_arrival_c REAL,
                    handoff_fee_inr INTEGER NOT NULL DEFAULT 5,
                    notes TEXT,
                    created_at TEXT NOT NULL,
                    handed_off_at TEXT,
                    rating_temp TEXT,
                    rating_wait_mins INTEGER,
                    source TEXT NOT NULL DEFAULT 'campus_mode_sim'
                );
                """
            )
            # Safe additive column check for existing SQLite files created before Epoch 4
            wave_cols = {
                r["name"] for r in conn.execute("PRAGMA table_info(express_waves)").fetchall()
            }
            if "corridor_merged" not in wave_cols:
                conn.execute(
                    "ALTER TABLE express_waves ADD COLUMN corridor_merged INTEGER NOT NULL DEFAULT 0"
                )
            if "corridor_partner_hall" not in wave_cols:
                conn.execute(
                    "ALTER TABLE express_waves ADD COLUMN corridor_partner_hall TEXT"
                )

    def counts(self) -> Dict[str, int]:
        with self.connect() as conn:
            halls_count = conn.execute("SELECT COUNT(*) FROM halls").fetchone()[0]
            eats_count = conn.execute("SELECT COUNT(*) FROM campus_outlets").fetchone()[0]
            waves_count = conn.execute("SELECT COUNT(*) FROM express_waves").fetchone()[0]
            orders_count = conn.execute("SELECT COUNT(*) FROM orders").fetchone()[0]
        return {
            "halls_count": int(halls_count),
            "eats_count": int(eats_count),
            "waves_count": int(waves_count),
            "orders_count": int(orders_count),
        }

    # --- Halls ---
    def list_halls(self) -> List[Dict[str, Any]]:
        with self.connect() as conn:
            rows = conn.execute("SELECT * FROM halls ORDER BY active_students DESC, code ASC").fetchall()
        return [self._row_to_hall(r) for r in rows]

    def get_hall(self, hall_id: str) -> Optional[Dict[str, Any]]:
        with self.connect() as conn:
            row = conn.execute("SELECT * FROM halls WHERE id = ?", (hall_id.lower(),)).fetchone()
        return self._row_to_hall(row) if row else None

    @staticmethod
    def _row_to_hall(row: sqlite3.Row) -> Dict[str, Any]:
        return {
            "id": row["id"],
            "code": row["code"],
            "name": row["name"],
            "campus_point_name": row["campus_point_name"],
            "lat": float(row["lat"]),
            "lng": float(row["lng"]),
            "handoff_fee_inr": int(row["handoff_fee_inr"]),
            "active_students": int(row["active_students"]),
            "distance_to_main_gate_km": float(row["distance_to_main_gate_km"]),
            "night_canteen_open": bool(row["night_canteen_open"]),
        }

    # --- Campus Eats ---
    def list_campus_eats(
        self,
        time_slot: Optional[str] = None,
        hall_id: Optional[str] = None,
    ) -> List[Dict[str, Any]]:
        with self.connect() as conn:
            outlets = conn.execute("SELECT * FROM campus_outlets ORDER BY is_night_canteen ASC, rating DESC").fetchall()
            items = conn.execute("SELECT * FROM menu_items WHERE parent_type = 'outlet'").fetchall()

        items_by_outlet: Dict[str, List[Dict[str, Any]]] = {}
        for item in items:
            items_by_outlet.setdefault(item["parent_id"], []).append(self._row_to_menu_item(item))

        result: List[Dict[str, Any]] = []
        for row in outlets:
            slots = json.loads(row["time_slots_json"])
            if time_slot and time_slot not in slots:
                continue
            walk_in = int(row["walk_in_queue_mins"])
            preorder = int(row["preorder_pickup_mins"])
            result.append(
                {
                    "id": row["id"],
                    "name": row["name"],
                    "category": row["category"],
                    "location_label": row["location_label"],
                    "hall_id": row["hall_id"],
                    "open_hours": row["open_hours"],
                    "time_slots": slots,
                    "walk_in_queue_mins": walk_in,
                    "preorder_pickup_mins": preorder,
                    "time_saved_mins": max(0, walk_in - preorder),
                    "rating": float(row["rating"]),
                    "is_night_canteen": bool(row["is_night_canteen"]),
                    "supports_cross_hall_drop": bool(row["supports_cross_hall_drop"]),
                    "badge": row["badge"],
                    "menu": items_by_outlet.get(row["id"], []),
                }
            )

        if hall_id:
            target = hall_id.lower()
            result.sort(key=lambda o: (0 if o["hall_id"] == target else 1, -o["time_saved_mins"]))

        return result

    def get_outlet(self, outlet_id: str) -> Optional[Dict[str, Any]]:
        with self.connect() as conn:
            row = conn.execute("SELECT * FROM campus_outlets WHERE id = ?", (outlet_id,)).fetchone()
            if not row:
                return None
            items = conn.execute(
                "SELECT * FROM menu_items WHERE parent_type = 'outlet' AND parent_id = ?", (outlet_id,)
            ).fetchall()
        walk_in = int(row["walk_in_queue_mins"])
        preorder = int(row["preorder_pickup_mins"])
        return {
            "id": row["id"],
            "name": row["name"],
            "category": row["category"],
            "location_label": row["location_label"],
            "hall_id": row["hall_id"],
            "open_hours": row["open_hours"],
            "time_slots": json.loads(row["time_slots_json"]),
            "walk_in_queue_mins": walk_in,
            "preorder_pickup_mins": preorder,
            "time_saved_mins": max(0, walk_in - preorder),
            "rating": float(row["rating"]),
            "is_night_canteen": bool(row["is_night_canteen"]),
            "supports_cross_hall_drop": bool(row["supports_cross_hall_drop"]),
            "badge": row["badge"],
            "menu": [self._row_to_menu_item(i) for i in items],
        }

    @staticmethod
    def _row_to_menu_item(row: sqlite3.Row) -> Dict[str, Any]:
        return {
            "id": row["id"],
            "parent_id": row["parent_id"],
            "name": row["name"],
            "price_inr": int(row["price_inr"]),
            "is_veg": bool(row["is_veg"]),
            "protein_g": int(row["protein_g"]),
            "calories": int(row["calories"]),
            "prep_mins": int(row["prep_mins"]),
            "tag": row["tag"],
            "popular": bool(row["popular"]),
        }

    # --- Express Waves ---
    def list_express_waves(
        self,
        hall_id: str = "lbs",
        time_slot: Optional[str] = None,
    ) -> List[Dict[str, Any]]:
        hall = self.get_hall(hall_id) or self.get_hall("lbs")
        campus_point_name = hall["campus_point_name"] if hall else "IIT KGP Campus Point"

        with self.connect() as conn:
            waves = conn.execute("SELECT * FROM express_waves").fetchall()
            restaurants = conn.execute("SELECT * FROM express_restaurants").fetchall()
            items = conn.execute("SELECT * FROM menu_items WHERE parent_type = 'express_restaurant'").fetchall()

        items_by_rest: Dict[str, List[Dict[str, Any]]] = {}
        for item in items:
            items_by_rest.setdefault(item["parent_id"], []).append(self._row_to_menu_item(item))

        rests_by_wave: Dict[str, List[Dict[str, Any]]] = {}
        for r in restaurants:
            thermal_r = estimate_thermal_arrival(
                int(r["express_post_cook_mins"]),
                int(r["solo_eta_mins"]),
            )
            rests_by_wave.setdefault(r["wave_id"], []).append(
                {
                    "id": r["id"],
                    "name": r["name"],
                    "cluster_id": r["cluster_id"],
                    "cuisine": r["cuisine"],
                    "rating": float(r["rating"]),
                    "distance_km": float(r["distance_km"]),
                    "solo_eta_mins": int(r["solo_eta_mins"]),
                    "solo_arrival_c": thermal_r["solo_arrival_c"],
                    "express_post_cook_mins": int(r["express_post_cook_mins"]),
                    "express_arrival_c": thermal_r["express_arrival_c"],
                    "tags": json.loads(r["tags_json"]),
                    "menu": items_by_rest.get(r["id"], []),
                }
            )

        slot_order = {"lunch": 0, "dinner": 1, "late_night": 2}
        hydrated = [
            self._hydrate_wave(w, campus_point_name, rests_by_wave.get(w["id"], []))
            for w in waves
        ]
        hydrated.sort(
            key=lambda w: (
                0 if (time_slot and w["time_slot"] == time_slot) else 1,
                slot_order.get(w["slot_key"], 9),
            )
        )
        return hydrated

    def get_express_wave(self, wave_id: str, hall_id: str = "lbs") -> Optional[Dict[str, Any]]:
        for wave in self.list_express_waves(hall_id=hall_id):
            if wave["id"] == wave_id:
                return wave
        return None

    @staticmethod
    def _hydrate_wave(
        row: sqlite3.Row,
        campus_point_name: str,
        restaurants: List[Dict[str, Any]],
    ) -> Dict[str, Any]:
        fee_info = compute_wave_fee(int(row["orders_joined"]))
        thermal = estimate_thermal_arrival(
            int(row["express_post_cook_mins"]),
            int(row["solo_transit_mins"]),
        )
        timeline = build_wave_timeline(
            row["cutoff_time"],
            row["cook_start_time"],
            row["depart_time"],
            row["eta_campus_point"],
            row["status"],
            campus_point_name,
        )
        return {
            "id": row["id"],
            "name": row["name"],
            "slot_key": row["slot_key"],
            "time_slot": row["time_slot"],
            "cluster_id": row["cluster_id"],
            "cluster_name": row["cluster_name"],
            "distance_km": float(row["distance_km"]),
            "cutoff_time": row["cutoff_time"],
            "cutoff_countdown_secs": int(row["cutoff_countdown_secs"]),
            "cook_start_time": row["cook_start_time"],
            "depart_time": row["depart_time"],
            "eta_campus_point": row["eta_campus_point"],
            "rider_name": row["rider_name"],
            "hot_box_id": row["hot_box_id"],
            "status": row["status"],
            "orders_joined": int(row["orders_joined"]),
            "target_free_threshold": int(row["target_free_threshold"]),
            "max_capacity": int(row["max_capacity"]),
            "corridor_merged": bool(row["corridor_merged"]) if "corridor_merged" in row.keys() else False,
            "corridor_partner_hall": row["corridor_partner_hall"] if "corridor_partner_hall" in row.keys() else None,
            **fee_info,
            "thermal": thermal,
            "timeline": timeline,
            "restaurants": restaurants,
        }

    # --- Orders & Console Mutations ---
    def create_express_wave_order(
        self,
        *,
        wave_id: str,
        hall_id: str,
        student_name: str,
        student_roll: str,
        items: List[Dict[str, Any]],
        instamart_addons: List[Dict[str, Any]],
        notes: Optional[str] = None,
    ) -> Dict[str, Any]:
        hall = self.get_hall(hall_id)
        if not hall:
            raise KeyError(f"Unknown IIT KGP hall: {hall_id}")

        with self.connect() as conn:
            wave_row = conn.execute("SELECT * FROM express_waves WHERE id = ?", (wave_id,)).fetchone()
            if not wave_row:
                raise KeyError(f"Unknown Express wave: {wave_id}")

            prev_orders = int(wave_row["orders_joined"])
            prev_fee = compute_wave_fee(prev_orders)["current_fee_inr"]
            new_orders = prev_orders + 1
            new_fee_info = compute_wave_fee(new_orders)
            new_fee = new_fee_info["current_fee_inr"]

            conn.execute(
                "UPDATE express_waves SET orders_joined = ? WHERE id = ?",
                (new_orders, wave_id),
            )

            subtotal = sum(int(i["price_inr"]) * int(i["quantity"]) for i in items) + sum(
                int(a["price_inr"]) * int(a["quantity"]) for a in instamart_addons
            )
            thermal = estimate_thermal_arrival(
                int(wave_row["express_post_cook_mins"]),
                int(wave_row["solo_transit_mins"]),
            )
            order_id = f"EXP-{uuid.uuid4().hex[:6].upper()}"
            otp = generate_otp()
            created_at = utc_now_iso()
            initial_status = "arrived_at_hub" if wave_row["status"] == "arrived" else "confirmed"

            conn.execute(
                """
                INSERT INTO orders (
                    id, order_type, hall_id, wave_id, outlet_id, outlet_name,
                    student_name, student_roll, items_json, instamart_addons_json,
                    subtotal_inr, delivery_fee_inr, savings_inr, total_inr,
                    pickup_slot, delivery_mode, pickup_otp, status,
                    estimated_arrival_c, handoff_fee_inr, notes, created_at, handed_off_at, source
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    order_id,
                    "express_wave",
                    hall["id"],
                    wave_id,
                    None,
                    wave_row["cluster_name"],
                    student_name,
                    student_roll,
                    json.dumps(items),
                    json.dumps(instamart_addons),
                    subtotal,
                    new_fee,
                    new_fee_info["savings_per_student_inr"],
                    subtotal + new_fee,
                    wave_row["eta_campus_point"],
                    "campus_point_otp",
                    otp,
                    initial_status,
                    thermal["express_arrival_c"],
                    hall["handoff_fee_inr"],
                    notes,
                    created_at,
                    None,
                    "campus_mode_sim",
                ),
            )

        updated_wave = self.get_express_wave(wave_id, hall_id=hall["id"])
        order = self.get_order(order_id)
        return {
            "order": order,
            "updated_wave": updated_wave,
            "fee_drop_triggered": new_fee < prev_fee,
            "previous_fee_inr": prev_fee,
            "new_fee_inr": new_fee,
        }

    def create_campus_eats_order(
        self,
        *,
        hall_id: str,
        outlet_id: str,
        student_name: str,
        student_roll: str,
        pickup_slot: Optional[str],
        delivery_mode: str,
        items: List[Dict[str, Any]],
        instamart_addons: List[Dict[str, Any]],
        notes: Optional[str] = None,
    ) -> Dict[str, Any]:
        hall = self.get_hall(hall_id)
        if not hall:
            raise KeyError(f"Unknown IIT KGP hall: {hall_id}")
        outlet = self.get_outlet(outlet_id)
        if not outlet:
            raise KeyError(f"Unknown Campus Eats outlet: {outlet_id}")

        subtotal = sum(int(i["price_inr"]) * int(i["quantity"]) for i in items) + sum(
            int(a["price_inr"]) * int(a["quantity"]) for a in instamart_addons
        )
        delivery_fee = 0 if delivery_mode == "skip_queue_pickup" else 10
        savings = 25 if delivery_mode == "skip_queue_pickup" else 20
        order_id = f"EAT-{uuid.uuid4().hex[:6].upper()}"
        otp = generate_otp()
        created_at = utc_now_iso()

        with self.connect() as conn:
            conn.execute(
                """
                INSERT INTO orders (
                    id, order_type, hall_id, wave_id, outlet_id, outlet_name,
                    student_name, student_roll, items_json, instamart_addons_json,
                    subtotal_inr, delivery_fee_inr, savings_inr, total_inr,
                    pickup_slot, delivery_mode, pickup_otp, status,
                    estimated_arrival_c, handoff_fee_inr, notes, created_at, handed_off_at, source
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    order_id,
                    "campus_eats",
                    hall["id"],
                    None,
                    outlet["id"],
                    outlet["name"],
                    student_name,
                    student_roll,
                    json.dumps(items),
                    json.dumps(instamart_addons),
                    subtotal,
                    delivery_fee,
                    savings,
                    subtotal + delivery_fee,
                    pickup_slot or "Next Class Break",
                    delivery_mode,
                    otp,
                    "queued",
                    72.0,
                    hall["handoff_fee_inr"],
                    notes,
                    created_at,
                    None,
                    "campus_mode_sim",
                ),
            )

        return {
            "order": self.get_order(order_id),
            "estimated_ready_mins": outlet["preorder_pickup_mins"],
            "time_saved_mins": outlet["time_saved_mins"],
        }

    def get_order(self, order_id: str) -> Optional[Dict[str, Any]]:
        with self.connect() as conn:
            row = conn.execute(
                """
                SELECT o.*, h.code AS hall_code, h.campus_point_name, w.name AS wave_name
                FROM orders o
                LEFT JOIN halls h ON h.id = o.hall_id
                LEFT JOIN express_waves w ON w.id = o.wave_id
                WHERE o.id = ?
                """,
                (order_id,),
            ).fetchone()
        return self._row_to_order(row) if row else None

    def list_orders(
        self,
        *,
        hall_id: Optional[str] = None,
        order_type: Optional[str] = None,
        wave_id: Optional[str] = None,
    ) -> List[Dict[str, Any]]:
        clauses: List[str] = []
        params: List[Any] = []
        if hall_id:
            clauses.append("o.hall_id = ?")
            params.append(hall_id.lower())
        if order_type:
            clauses.append("o.order_type = ?")
            params.append(order_type)
        if wave_id:
            clauses.append("o.wave_id = ?")
            params.append(wave_id)
        where = f"WHERE {' AND '.join(clauses)}" if clauses else ""

        with self.connect() as conn:
            rows = conn.execute(
                f"""
                SELECT o.*, h.code AS hall_code, h.campus_point_name, w.name AS wave_name
                FROM orders o
                LEFT JOIN halls h ON h.id = o.hall_id
                LEFT JOIN express_waves w ON w.id = o.wave_id
                {where}
                ORDER BY o.created_at DESC
                """,
                params,
            ).fetchall()
        return [self._row_to_order(r) for r in rows]

    @staticmethod
    def _row_to_order(row: sqlite3.Row) -> Dict[str, Any]:
        return {
            "id": row["id"],
            "order_type": row["order_type"],
            "hall_id": row["hall_id"],
            "hall_code": row["hall_code"] or row["hall_id"].upper(),
            "campus_point_name": row["campus_point_name"] or "IIT KGP Campus Point",
            "wave_id": row["wave_id"],
            "wave_name": row["wave_name"],
            "outlet_id": row["outlet_id"],
            "outlet_name": row["outlet_name"],
            "student_name": row["student_name"],
            "student_roll": row["student_roll"],
            "items": json.loads(row["items_json"]),
            "instamart_addons": json.loads(row["instamart_addons_json"]),
            "subtotal_inr": int(row["subtotal_inr"]),
            "delivery_fee_inr": int(row["delivery_fee_inr"]),
            "savings_inr": int(row["savings_inr"]),
            "total_inr": int(row["total_inr"]),
            "pickup_slot": row["pickup_slot"],
            "delivery_mode": row["delivery_mode"],
            "pickup_otp": row["pickup_otp"],
            "status": row["status"],
            "estimated_arrival_c": float(row["estimated_arrival_c"]) if row["estimated_arrival_c"] is not None else None,
            "handoff_fee_inr": int(row["handoff_fee_inr"]),
            "created_at": row["created_at"],
            "handed_off_at": row["handed_off_at"],
            "rating_temp": row["rating_temp"] if "rating_temp" in row.keys() else None,
            "rating_wait_mins": int(row["rating_wait_mins"]) if "rating_wait_mins" in row.keys() and row["rating_wait_mins"] is not None else None,
            "source": row["source"],
        }

    def simulate_corridor_merge(
        self,
        wave_id: str,
        *,
        hall_id: str = "lbs",
    ) -> Dict[str, Any]:
        """Simulate T-15m Curfew-Safe Adaptive Corridor Merge (2-stop sequential per-hall Campus Point drop)."""
        corridor_pairs: Dict[str, str] = {
            "lbs": "mmm",
            "mmm": "lbs",
            "snig": "mt",
            "mt": "snig",
            "patel": "azad",
            "azad": "patel",
            "nehru": "llr",
            "llr": "nehru",
            "rp": "brh",
            "brh": "rp",
        }
        primary_hall = self.get_hall(hall_id) or self.get_hall("lbs")
        primary_id = primary_hall["id"] if primary_hall else "lbs"
        primary_code = primary_hall["code"] if primary_hall else "LBS"
        partner_id = corridor_pairs.get(primary_id, "mmm")
        partner_hall = self.get_hall(partner_id)
        partner_code = partner_hall["code"] if partner_hall else "MMM"

        with self.connect() as conn:
            wave_row = conn.execute("SELECT * FROM express_waves WHERE id = ?", (wave_id,)).fetchone()
            if not wave_row:
                raise KeyError(f"Unknown Express wave: {wave_id}")

            prev_orders = int(wave_row["orders_joined"])
            prev_fee = compute_wave_fee(prev_orders)["current_fee_inr"]
            already_merged = bool(wave_row["corridor_merged"]) if "corridor_merged" in wave_row.keys() else False

            if already_merged:
                new_orders = prev_orders
                new_post_cook = int(wave_row["express_post_cook_mins"])
                partner_code = wave_row["corridor_partner_hall"] or partner_code
            else:
                # Pool adjacent hall corridor orders (e.g. +7 MMM orders -> 4 + 7 = 11/15, drops fee ₹25 -> ₹15!)
                partner_orders = 7
                new_orders = max(11, prev_orders + partner_orders) if prev_orders < 10 else prev_orders + 3
                # Sequential 2-stop per-hall Campus Point drop adds +3 min hop (zero curfew walking!)
                new_post_cook = int(wave_row["express_post_cook_mins"]) + 3
                conn.execute(
                    """
                    UPDATE express_waves
                    SET orders_joined = ?,
                        express_post_cook_mins = ?,
                        corridor_merged = 1,
                        corridor_partner_hall = ?
                    WHERE id = ?
                    """,
                    (new_orders, new_post_cook, partner_code, wave_id),
                )

        updated_wave = self.get_express_wave(wave_id, hall_id=primary_id)
        new_fee = updated_wave["current_fee_inr"] if updated_wave else compute_wave_fee(new_orders)["current_fee_inr"]
        # Worst-case Stop #1 + 2-stop Corridor Merge (+3m above avg) stays safely >60°C
        worst_case_thermal = estimate_thermal_arrival(new_post_cook + 3, int(wave_row["solo_transit_mins"]))
        corridor_label = f"{primary_code} + {partner_code} (2-Stop Per-Hall Drop)"

        return {
            "merged": True,
            "already_merged": already_merged,
            "wave": updated_wave,
            "corridor_label": corridor_label,
            "partner_hall_code": partner_code,
            "previous_orders": prev_orders,
            "new_orders": new_orders,
            "previous_fee_inr": prev_fee,
            "new_fee_inr": new_fee,
            "worst_case_stop1_temp_c": worst_case_thermal["express_arrival_c"],
            "cancellation_sla": "0% Cancellations (Eco Saver / IM co-load fallback if corridor < 4)",
            "message": (
                f"T-15m Corridor Merge activated ({corridor_label}): {prev_orders}→{new_orders}/15 joined, "
                f"retroactive fee dropped ₹{prev_fee}→₹{new_fee}, worst-case Stop #1 {worst_case_thermal['express_arrival_c']}°C (>60°C)."
            ),
        }

    def mark_wave_arrived(
        self,
        wave_id: str,
        *,
        hall_id: Optional[str] = None,
        measured_temp_c: Optional[float] = None,
    ) -> Dict[str, Any]:
        with self.connect() as conn:
            wave_row = conn.execute("SELECT * FROM express_waves WHERE id = ?", (wave_id,)).fetchone()
            if not wave_row:
                raise KeyError(f"Unknown wave: {wave_id}")

            thermal = estimate_thermal_arrival(
                int(wave_row["express_post_cook_mins"]),
                int(wave_row["solo_transit_mins"]),
            )
            temp_val = round(float(measured_temp_c), 1) if measured_temp_c is not None else thermal["express_arrival_c"]
            arrived_at = utc_now_iso()

            conn.execute(
                "UPDATE express_waves SET status = 'arrived', arrived_at = ?, measured_temp_c = ? WHERE id = ?",
                (arrived_at, temp_val, wave_id),
            )
            if hall_id:
                conn.execute(
                    """
                    UPDATE orders
                    SET status = 'arrived_at_hub', estimated_arrival_c = ?
                    WHERE wave_id = ? AND hall_id = ? AND status IN ('queued', 'confirmed', 'preparing', 'dispatched')
                    """,
                    (temp_val, wave_id, hall_id.lower()),
                )
            else:
                conn.execute(
                    """
                    UPDATE orders
                    SET status = 'arrived_at_hub', estimated_arrival_c = ?
                    WHERE wave_id = ? AND status IN ('queued', 'confirmed', 'preparing', 'dispatched')
                    """,
                    (temp_val, wave_id),
                )

        ready_orders = self.list_orders(hall_id=hall_id, wave_id=wave_id)
        return {
            "wave_id": wave_id,
            "status": "arrived",
            "arrived_at": arrived_at,
            "measured_temp_c": temp_val,
            "orders_ready_count": sum(1 for o in ready_orders if o["status"] == "arrived_at_hub"),
            "orders": ready_orders,
        }

    def update_order_status(self, order_id: str, status: str) -> Optional[Dict[str, Any]]:
        handed_off_at = utc_now_iso() if status == "handed_off" else None
        with self.connect() as conn:
            existing = conn.execute("SELECT id, handed_off_at FROM orders WHERE id = ?", (order_id,)).fetchone()
            if not existing:
                return None
            final_handed = existing["handed_off_at"] or handed_off_at
            conn.execute(
                "UPDATE orders SET status = ?, handed_off_at = ? WHERE id = ?",
                (status, final_handed, order_id),
            )
        return self.get_order(order_id)

    def verify_handoff_otp(
        self,
        *,
        otp: str,
        order_id: Optional[str] = None,
        hall_id: Optional[str] = None,
    ) -> Dict[str, Any]:
        cleaned = otp.strip()
        with self.connect() as conn:
            if order_id:
                row = conn.execute(
                    "SELECT * FROM orders WHERE id = ?",
                    (order_id,),
                ).fetchone()
                if not row:
                    raise ValueError(f"Order '{order_id}' not found.")
                if row["status"] == "handed_off":
                    raise ValueError("Order has already been handed off.")
                if row["pickup_otp"] != cleaned:
                    raise ValueError("Invalid 4-digit OTP for this order.")
            else:
                clauses = ["pickup_otp = ?", "status != 'handed_off'", "status != 'cancelled'"]
                params: List[Any] = [cleaned]
                if hall_id:
                    clauses.append("hall_id = ?")
                    params.append(hall_id.lower())
                row = conn.execute(
                    f"SELECT * FROM orders WHERE {' AND '.join(clauses)} ORDER BY created_at DESC LIMIT 1",
                    params,
                ).fetchone()
                if not row:
                    raise ValueError("Invalid OTP or order already handed off.")

            now_iso = utc_now_iso()
            conn.execute(
                "UPDATE orders SET status = 'handed_off', handed_off_at = ? WHERE id = ?",
                (now_iso, row["id"]),
            )
            hall_earnings_row = conn.execute(
                "SELECT COALESCE(SUM(handoff_fee_inr), 0) AS total_earned FROM orders WHERE hall_id = ? AND status = 'handed_off'",
                (row["hall_id"],),
            ).fetchone()
            total_earned = int(hall_earnings_row["total_earned"])

        order = self.get_order(row["id"])
        fee = int(row["handoff_fee_inr"])
        return {
            "verified": True,
            "order": order,
            "handoff_fee_credited_inr": fee,
            "hall_total_earnings_inr": total_earned,
            "message": f"OTP verified! Parcel handed off and ₹{fee} credited to {order['campus_point_name']}.",
        }

    def record_handoff_rating(
        self,
        *,
        order_id: str,
        rating_temp: str,
        wait_mins: Optional[int] = None,
    ) -> Dict[str, Any]:
        with self.connect() as conn:
            row = conn.execute("SELECT id FROM orders WHERE id = ?", (order_id,)).fetchone()
            if not row:
                raise KeyError(f"Order '{order_id}' not found.")
            conn.execute(
                "UPDATE orders SET rating_temp = ?, rating_wait_mins = ? WHERE id = ?",
                (rating_temp, wait_mins, order_id),
            )
            stats_row = conn.execute(
                """
                SELECT
                    COUNT(rating_temp) AS total_rated,
                    SUM(CASE WHEN rating_temp = 'hot' THEN 1 ELSE 0 END) AS hot_rated
                FROM orders
                WHERE rating_temp IS NOT NULL
                """
            ).fetchone()
        total_rated = int(stats_row["total_rated"] or 0)
        hot_rated = int(stats_row["hot_rated"] or 0)
        hot_pct = round((hot_rated / total_rated) * 100.0, 1) if total_rated else 0.0
        return {
            "order": self.get_order(order_id),
            "total_ratings_count": total_rated,
            "hot_ratings_count": hot_rated,
            "live_hot_rating_pct": hot_pct,
        }

    def get_campus_point_console(self, hall_id: str) -> Dict[str, Any]:
        hall = self.get_hall(hall_id)
        if not hall:
            raise KeyError(f"Unknown hall: {hall_id}")

        waves = self.list_express_waves(hall_id=hall["id"])
        all_hall_orders = self.list_orders(hall_id=hall["id"])
        wave_orders = [o for o in all_hall_orders if o["order_type"] == "express_wave"]
        eats_orders = [o for o in all_hall_orders if o["order_type"] == "campus_eats"]

        incoming_waves = []
        for w in waves:
            w_orders = [o for o in wave_orders if o["wave_id"] == w["id"]]
            incoming_waves.append(
                {
                    "wave_id": w["id"],
                    "wave_name": w["name"],
                    "cluster_name": w["cluster_name"],
                    "eta_campus_point": w["eta_campus_point"],
                    "rider_name": w["rider_name"],
                    "hot_box_id": w["hot_box_id"],
                    "status": w["status"],
                    "total_parcels_for_hall": len(w_orders),
                    "total_wave_orders": w["orders_joined"],
                    "verified_count": sum(1 for o in w_orders if o["status"] == "handed_off"),
                    "expected_arrival_c": w["thermal"]["express_arrival_c"],
                }
            )

        verified_handoffs = sum(1 for o in all_hall_orders if o["status"] == "handed_off")
        pending_handoffs = sum(1 for o in wave_orders if o["status"] != "handed_off" and o["status"] != "cancelled")
        handoff_earnings = sum(o["handoff_fee_inr"] for o in all_hall_orders if o["status"] == "handed_off")
        active_eats = sum(1 for o in eats_orders if o["status"] in ("queued", "confirmed", "preparing", "ready_for_pickup"))

        return {
            "hall": hall,
            "incoming_waves": incoming_waves,
            "wave_orders": wave_orders,
            "eats_orders": eats_orders,
            "stats": {
                "total_parcels_today": len(wave_orders),
                "verified_handoffs": verified_handoffs,
                "pending_handoffs": pending_handoffs,
                "handoff_earnings_inr": handoff_earnings,
                "handoff_fee_per_parcel_inr": hall["handoff_fee_inr"],
                "active_eats_queue": active_eats,
            },
            "source": "campus_mode_sim",
        }


campus_db = CampusDatabase()

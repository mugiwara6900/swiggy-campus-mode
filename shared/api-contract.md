# Swiggy Campus Mode — Shared API Contract

**Base URL:** `http://localhost:8000` (configurable via `NEXT_PUBLIC_API_URL`)  
**Content-Type:** `application/json`  
**CORS Allowed Origins:** `http://localhost:3000`, `http://127.0.0.1:3000`

---

## Core Conventions & Compliance Guarantees

1. **Data Provenance Tags (`source`):**
   - `"live_swiggy_mcp"` — Real response fetched from `https://mcp.swiggy.com/food`, `/im`, or `/dineout` via OAuth 2.1 + PKCE JSON-RPC 2.0.
   - `"campus_mode_sim"` — Local SQLite-backed Campus Mode simulation (IIT Kharagpur halls, Campus Eats, Campus Express waves, OTP handoffs, modeled ops metrics).
   - `"campus_fallback"` — Graceful fallback returned by MCP proxy endpoints when Swiggy MCP OAuth is not connected yet or temporarily rate-limited.
2. **Hard Safety Guard (No Real COD Orders):**
   - Swiggy MCP Food/Instamart orders are COD-only and non-cancellable.
   - `place_food_order`, `checkout`, and `confirm_order` are **hard-blocked** inside `backend/app/mcp_client.py` (`PermissionError`).
   - All demo confirmations commit strictly to local SQLite (`backend/campus_mode.db`) and return an explicit `disclaimer` confirming no real Swiggy COD order was placed.
3. **Time-of-Day Slot Parameter (`time_slot`):**
   - Accepted values: `"day" | "evening" | "night"`
   - Maps to the frontend Demo Switcher:
     - `12:15 PM Class Break` → `"day"` (Lunch wave `wave-lunch-1pm`, Daytime Campus Eats)
     - `7:10 PM Dinner Wave` → `"evening"` (Dinner wave `wave-dinner-730pm`, Evening Campus Eats + early night prep)
     - `11:30 PM Late Night` → `"night"` (Late-night wave `wave-night-1030pm`, Hall Night Canteens 10 PM–3 AM)

---

## TypeScript Interfaces (`frontend/lib/types.ts`)

```ts
export type DataSource = "live_swiggy_mcp" | "campus_mode_sim" | "campus_fallback";
export type TimeSlot = "day" | "evening" | "night";
export type WaveStatus = "open" | "locked" | "dispatched" | "arrived";
export type OrderType = "express_wave" | "campus_eats";
export type OrderStatus =
  | "queued"
  | "confirmed"
  | "preparing"
  | "ready_for_pickup"
  | "dispatched"
  | "arrived_at_hub"
  | "handed_off"
  | "cancelled";

export interface HealthResponse {
  status: "ok" | "degraded";
  service: string;
  timestamp: string;
  gemini: {
    configured: boolean;
    ready: boolean;
    model: string;
    mode: string;
    note: string;
  };
  swiggy_mcp: {
    authenticated: boolean;
    client_registered: boolean;
    redirect_uri: string;
    expires_at: string | null;
    blocked_tools: string[];
  };
  db: {
    ready: boolean;
    halls_count: number;
    eats_count: number;
    waves_count: number;
  };
}

export interface Hall {
  id: string; // "lbs" | "mmm" | "llr" | "patel" | "azad" | "nehru" | "rp" | "brh" | "snig" | "mt"
  code: string; // "LBS", "MMM", etc.
  name: string; // "Lal Bahadur Shastri Hall"
  campus_point_name: string; // "LBS Hall Night Canteen & Drop Hub"
  lat: number;
  lng: number;
  handoff_fee_inr: number; // 5
  active_students: number;
  distance_to_main_gate_km: number;
  night_canteen_open: boolean;
}

export interface MenuItem {
  id: string;
  parent_id: string; // outlet_id or restaurant_id
  name: string;
  price_inr: number;
  is_veg: boolean;
  protein_g: number;
  calories: number;
  prep_mins: number;
  tag: string; // e.g. "Bestseller", "High Protein", "Campus Classic"
  popular: boolean;
}

export interface InstamartAddon {
  id: string;
  name: string;
  category: string;
  price_inr: number;
  weight_label: string;
  badge: string;
  source: DataSource;
}

export interface BreakSlot {
  id: string;
  label: string; // "12:00 PM Nalanda Break"
  pickup_time: string;
  drop_zone: string;
  cutoff_mins_left: number;
}

export interface CampusOutlet {
  id: string;
  name: string;
  category: string;
  location_label: string;
  hall_id: string | null;
  open_hours: string;
  time_slots: TimeSlot[];
  walk_in_queue_mins: number;
  preorder_pickup_mins: number;
  time_saved_mins: number;
  rating: number;
  is_night_canteen: boolean;
  supports_cross_hall_drop: boolean;
  badge: string;
  menu: MenuItem[];
}

export interface FeeTier {
  min_orders: number;
  fee_inr: number;
  label: string;
}

export interface ThermalPoint {
  minute: number;
  express_c: number;
  solo_c: number;
}

export interface ThermalEstimate {
  cook_finish_c: number;
  ambient_c: number;
  express_post_cook_mins: number;
  express_arrival_c: number;
  solo_transit_mins: number;
  solo_arrival_c: number;
  temp_advantage_c: number;
  hot_arrival_guaranteed: boolean;
  guarantee_badge: string;
  curve: ThermalPoint[];
}

export interface WaveStage {
  step: number;
  label: string;
  time_label: string;
  status: "done" | "active" | "upcoming";
  detail: string;
}

export interface ExpressRestaurant {
  id: string;
  name: string;
  cluster_id: string;
  cuisine: string;
  rating: number;
  distance_km: number;
  solo_eta_mins: number;
  solo_arrival_c: number;
  express_post_cook_mins: number;
  express_arrival_c: number;
  tags: string[];
  menu: MenuItem[];
}

export interface ExpressWave {
  id: string; // "wave-lunch-1pm" | "wave-dinner-730pm" | "wave-night-1030pm"
  name: string;
  slot_key: "lunch" | "dinner" | "late_night";
  time_slot: TimeSlot;
  cluster_id: string;
  cluster_name: string;
  distance_km: number;
  cutoff_time: string;
  cutoff_countdown_secs: number;
  cook_start_time: string;
  depart_time: string;
  eta_campus_point: string;
  rider_name: string;
  hot_box_id: string;
  status: WaveStatus;
  orders_joined: number;
  target_free_threshold: number; // 15
  max_capacity: number; // 15 (rigid 3-shelf 55L EPP rack; Rider #2 auto-splits at 16+)
  corridor_merged?: boolean;
  corridor_partner_hall?: string | null;
  current_fee_inr: number; // 25 (pilot cap) | 15 | 0
  solo_fee_inr: number; // 49
  savings_per_student_inr: number;
  next_tier_fee_inr: number | null;
  orders_to_next_tier: number;
  orders_to_free_delivery: number;
  campus_streak_aligned: boolean;
  thermal: ThermalEstimate;
  timeline: WaveStage[];
  restaurants: ExpressRestaurant[];
}

export interface CartItemInput {
  item_id: string;
  name: string;
  quantity: number;
  price_inr: number;
  restaurant_name?: string;
  is_veg?: boolean;
}

export interface CampusOrder {
  id: string;
  order_type: OrderType;
  hall_id: string;
  hall_code: string;
  campus_point_name: string;
  wave_id: string | null;
  wave_name: string | null;
  outlet_id: string | null;
  outlet_name: string | null;
  student_name: string;
  student_roll: string;
  items: CartItemInput[];
  instamart_addons: CartItemInput[];
  subtotal_inr: number;
  delivery_fee_inr: number;
  savings_inr: number;
  total_inr: number;
  pickup_slot: string | null;
  delivery_mode: string; // "campus_point_otp" | "skip_queue_pickup" | "cross_hall_drop"
  pickup_otp: string; // 4-digit string e.g. "4829"
  status: OrderStatus;
  estimated_arrival_c: number | null;
  handoff_fee_inr: number;
  created_at: string;
  handed_off_at: string | null;
  rating_temp?: "hot" | "warm" | "cold" | null;
  rating_wait_mins?: number | null;
  source: DataSource;
}

export interface SwiggyAuthStartResponse {
  authorize_url: string;
  state: string;
  redirect_uri: string;
  client_id: string;
  scopes: string;
  manual_fallback_instructions: string;
}

export interface SwiggyAuthStatusResponse {
  authenticated: boolean;
  client_registered: boolean;
  redirect_uri: string;
  expires_at: string | null;
  scopes: string[];
  session_ids: Record<string, string>;
  blocked_tools: string[];
  last_error: string | null;
}

export interface McpToolInfo {
  vertical: "food" | "im" | "dineout";
  name: string;
  description: string;
  blocked: boolean;
}

export interface McpProxyResponse<T = unknown> {
  source: DataSource;
  is_live: boolean;
  vertical: "food" | "im" | "dineout";
  tool_name: string;
  latency_ms: number;
  safety_blocked_tools: string[];
  data: T;
  note?: string;
}

export interface ToolTraceEntry {
  step: number;
  server: "mcp.swiggy.com/food" | "mcp.swiggy.com/im" | "campus_express" | "campus_eats";
  tool_name: string;
  source: DataSource;
  status: "ok" | "fallback" | "blocked";
  latency_ms: number;
  args_summary: string;
  result_preview: string;
}

export interface ConciergeRecommendation {
  id: string;
  title: string;
  subtitle: string;
  channel: "campus_express" | "campus_eats" | "swiggy_mcp_food" | "swiggy_mcp_im";
  source: DataSource;
  price_inr: number;
  delivery_fee_inr: number;
  eta_label: string;
  temp_label: string;
  why_this: string;
  wave_id?: string | null;
  outlet_id?: string | null;
  restaurant_id?: string | null;
  item_id?: string | null;
  item_name?: string | null;
  action_label: string;
}

export interface CartPreview {
  channel: "campus_express" | "campus_eats" | "swiggy_mcp_food";
  source: DataSource;
  items: CartItemInput[];
  subtotal_inr: number;
  delivery_fee_inr: number;
  savings_inr: number;
  total_inr: number;
  can_place_real_order: false;
  safety_note: string;
}

export interface ConciergeChatResponse {
  reply: string;
  mode: "gemini_live_mcp" | "gemini_campus_sim" | "fallback_live_mcp" | "fallback_campus_sim";
  recommendations: ConciergeRecommendation[];
  tool_trace: ToolTraceEntry[];
  cart_preview: CartPreview | null;
  suggested_followups: string[];
}

export interface ConsoleWaveSummary {
  wave_id: string;
  wave_name: string;
  cluster_name: string;
  eta_campus_point: string;
  rider_name: string;
  hot_box_id: string;
  status: WaveStatus;
  total_parcels_for_hall: number;
  total_wave_orders: number;
  verified_count: number;
  expected_arrival_c: number;
}

export interface CampusPointConsoleResponse {
  hall: Hall;
  incoming_waves: ConsoleWaveSummary[];
  wave_orders: CampusOrder[];
  eats_orders: CampusOrder[];
  stats: {
    total_parcels_today: number;
    verified_handoffs: number;
    pending_handoffs: number;
    handoff_earnings_inr: number;
    handoff_fee_per_parcel_inr: number;
    active_eats_queue: number;
  };
  source: "campus_mode_sim";
}

export interface OpsSummaryResponse {
  is_modeled: true;
  source: "campus_mode_sim";
  disclaimer: string;
  live_prototype_metrics: {
    total_wave_orders: number;
    total_eats_orders: number;
    verified_handoffs: number;
    live_canteen_earnings_inr: number;
    active_waves_count: number;
    avg_wave_fill_pct: number;
    total_ratings_count?: number;
    hot_ratings_count?: number;
    live_hot_rating_pct?: number | null;
  };
  pilot_spec?: {
    halls_count: number;
    daily_slots: number;
    campuses_screened: number;
    framing: string;
    phase1_monthly_canteen_range_inr?: string;
    full_kgp_halls_count?: number;
    full_kgp_daily_slots?: number;
    full_kgp_monthly_canteen_range_inr?: string;
  };
  breakeven_model?: {
    formula: string;
    default_inputs: {
      run_cost_R_inr: number; // 180 (illustrative)
      handoff_fee_H_inr: number; // 5 (illustrative)
      solo_trip_cost_S_inr: number; // 60 (illustrative)
      min_orders_n: number; // 4
    };
    disclaimer: string;
    is_modeled: true;
  };
  modeled_pilot_kpis: {
    is_modeled: true;
    campus_name: string;
    addressable_students: number;
    avg_wave_fill_pct: number;
    rider_trips_saved_pct: number;
    rider_trips_saved_daily: number;
    on_time_hot_pct: number;
    solo_baseline_hot_pct: number;
    avg_express_arrival_c: number;
    avg_solo_arrival_c: number;
    monthly_canteen_handoff_revenue_inr: number;
    per_order_delivery_cost_solo_inr: number;
    per_order_delivery_cost_express_inr: number;
    contribution_margin_lift_inr: number;
  };
  wave_breakdown: Array<{
    wave_id: string;
    name: string;
    cluster_name: string;
    orders_joined: number;
    max_capacity: number;
    fill_pct: number;
    current_fee_inr: number;
    rider_trips_saved: number;
    express_arrival_c: number;
    status: WaveStatus;
  }>;
  unit_economics_comparison: Array<{
    metric: string;
    solo_delivery: string;
    campus_express: string;
    delta_label: string;
    is_modeled: true;
  }>;
}
```

---

## Endpoint Reference

### 1. System Health
- **`GET /api/health`**
  - Response `200`: `HealthResponse` (never exposes API keys or access tokens).

---

### 2. Swiggy MCP OAuth 2.1 + PKCE + Dynamic Client Registration (RFC 7591)
- **`POST /api/auth/swiggy/start`**
  - Request body (optional): `{ "redirect_uri"?: string }` (frontend defaults to same-origin `http://localhost:3000/callback` to avoid Chromium raw-IPv4 loopback blocks; backend also supports `http://127.0.0.1:8000/callback`, both verified whitelisted on Swiggy's `/auth/check-redirect-uri`).
  - Response `200`: `SwiggyAuthStartResponse` (includes `authorize_url` for Phone+OTP consent + automatic loopback redirect instructions).
- **Same-origin Next.js callback `GET /callback` (`http://localhost:3000/callback?code=...&state=...`)** plus FastAPI loopback **`GET /callback`** and **`GET /api/auth/swiggy/callback`** (`http://127.0.0.1:8000/callback`)
  - Exchanges authorization code + PKCE verifier with `https://mcp.swiggy.com/auth/token` (JSON body per Swiggy `authenticate.md`), saves tokens to `backend/.swiggy_tokens.json`, and notifies the parent Campus Mode tab via `BroadcastChannel` + `localStorage` + `postMessage`.
- **`POST /api/auth/swiggy/exchange-code`**
  - Used by Next.js `/callback` and the Step 2 manual fallback. Also recursively unwraps Swiggy's cached Cookie Flow URL (`https://mcp.swiggy.com/auth?success=true&redirect_uri=...`) if pasted.
  - Request body: `{ "callback_url"?: string, "code"?: string, "state"?: string }`
  - Response `200`: `{ "authenticated": true, "message": string, "expires_at": string | null, "scopes": string[] }`
  - Response `400`: `{ "detail": string }` with actionable guidance if user pasted a pre-OTP Swiggy login URL, SMS OTP, or an expired 120s code.
- **`GET /api/auth/swiggy/status`**
  - Response `200`: `SwiggyAuthStatusResponse`
- **`POST /api/auth/swiggy/logout`**
  - Clears tokens in memory and removes `backend/.swiggy_tokens.json`.
  - Response `200`: `{ "authenticated": false, "message": string }`

---

### 3. Live Swiggy MCP Proxy Routes
All MCP proxy routes transparently return `source: "live_swiggy_mcp"` when authenticated and Swiggy responds, or `source: "campus_fallback"` with structured IIT KGP fallback data when unauthenticated. `place_food_order`, `checkout`, and `confirm_order` are **always blocked**.

- **`GET /api/mcp/tools?vertical=food|im|dineout|all`**
  - Response `200`: `{ "source": DataSource, "is_live": boolean, "tools": McpToolInfo[], "blocked_tools": string[], "latency_ms": number }`
- **`POST /api/mcp/food/search`**
  - Body: `{ "query": string, "address_id"?: string, "lat"?: number, "lng"?: number }`
  - Response `200`: `McpProxyResponse<{ restaurants: Array<{ id: string; name: string; cuisine: string; rating: number; eta_mins: number; cost_for_two_inr: number; distance_km?: number; is_open: boolean; raw?: unknown }> }>`
- **`POST /api/mcp/food/menu`**
  - Body: `{ "restaurant_id": string, "query"?: string, "address_id"?: string }`
  - Response `200`: `McpProxyResponse<{ restaurant_id: string; cached: boolean; items: Array<{ id: string; name: string; price_inr: number; is_veg: boolean; description?: string; raw?: unknown }> }>`
- **`GET /api/mcp/food/cart`**
  - Response `200`: `McpProxyResponse<{ items: CartItemInput[]; subtotal_inr: number; can_place_real_order: false; safety_note: string; raw?: unknown }>`
- **`POST /api/mcp/food/cart`**
  - Body: `{ "action": "add" | "update" | "clear" | "preview", "restaurant_id"?: string, "item_id"?: string, "item_name"?: string, "quantity"?: number, "price_inr"?: number, "address_id"?: string }`
  - Response `200`: `McpProxyResponse<{ items: CartItemInput[]; subtotal_inr: number; can_place_real_order: false; safety_note: string; raw?: unknown }>`
- **`POST /api/mcp/im/search`**
  - Body: `{ "query": string, "address_id"?: string }`
  - Response `200`: `McpProxyResponse<{ products: InstamartAddon[]; raw?: unknown }>`

---

### 4. Campus Mode — Halls, Eats & Express Waves
- **`GET /api/campus/halls`**
  - Response `200`: `{ "halls": Hall[], "default_hall_id": "lbs", "source": "campus_mode_sim" }`
- **`GET /api/campus/eats?time_slot=day|evening|night&hall_id=lbs`**
  - Response `200`: `{ "time_slot": TimeSlot, "hall_id": string, "outlets": CampusOutlet[], "break_slots": BreakSlot[], "instamart_addons": InstamartAddon[], "source": "campus_mode_sim" }`
- **`GET /api/campus/express/waves?hall_id=lbs&time_slot=evening`**
  - `time_slot` is optional (if omitted, returns all 3 daily waves sorted with active slot first).
  - Response `200`: `{ "hall_id": string, "hall": Hall, "waves": ExpressWave[], "fee_tiers": FeeTier[], "instamart_addons": InstamartAddon[], "source": "campus_mode_sim" }`
- **`POST /api/campus/express/waves/{wave_id}/corridor-merge`**
  - Simulates `T-15m` Curfew-Safe Adaptive Corridor Merge on an underfilled wave (e.g., `10:30 PM` `4/15` → pools adjacent corridor hall like `LBS + MMM` to `11/15`, retroactively drops fee `₹25 → ₹15`, schedules sequential 2-stop per-hall Campus Point drop, worst-case Stop #1 stays `>60°C`, 0% cancellation SLA). Cleanly reverted by `POST /api/demo/reset`.
  - Body (optional): `{ "hall_id": "lbs" }`
  - Response `200`: `{ "merged": true, "already_merged": boolean, "wave": ExpressWave, "corridor_label": string, "partner_hall_code": string, "previous_orders": number, "new_orders": number, "previous_fee_inr": number, "new_fee_inr": number, "worst_case_stop1_temp_c": number, "cancellation_sla": string, "message": string, "source": "campus_mode_sim" }`
- **`POST /api/campus/express/waves/{wave_id}/join`**
  - Body:
    ```json
    {
      "hall_id": "lbs",
      "student_name": "Aarav Sharma",
      "student_roll": "22CS10042",
      "items": [
        { "item_id": "ph-1", "name": "Farmhouse Pan Pizza (Medium)", "quantity": 1, "price_inr": 349, "restaurant_name": "Pizza Hut (Medinipur)", "is_veg": true }
      ],
      "instamart_addons": [
        { "item_id": "im-coke-750", "name": "Coca-Cola 750ml Chilled", "quantity": 1, "price_inr": 45 }
      ],
      "notes": "Extra oregano"
    }
    ```
  - Response `201`:
    ```json
    {
      "order": { "...CampusOrder with 4-digit pickup_otp..." },
      "updated_wave": { "...ExpressWave with incremented orders_joined & updated fee..." },
      "fee_drop_triggered": true,
      "previous_fee_inr": 25,
      "new_fee_inr": 15,
      "disclaimer": "Simulated Campus Express order confirmed for IIT KGP prototype demo. No real Swiggy COD order was placed.",
      "source": "campus_mode_sim"
    }
    ```
- **`POST /api/campus/eats/order`**
  - Body:
    ```json
    {
      "hall_id": "lbs",
      "outlet_id": "eats-tikka",
      "student_name": "Aarav Sharma",
      "student_roll": "22CS10042",
      "pickup_slot": "12:00 PM Nalanda Break",
      "delivery_mode": "skip_queue_pickup",
      "items": [
        { "item_id": "tik-1", "name": "Paneer Roll (Double)", "quantity": 1, "price_inr": 75, "is_veg": true }
      ],
      "instamart_addons": [],
      "notes": "Less spicy"
    }
    ```
  - Response `201`:
    ```json
    {
      "order": { "...CampusOrder..." },
      "estimated_ready_mins": 5,
      "time_saved_mins": 17,
      "disclaimer": "Simulated Campus Eats pre-order confirmed for IIT KGP prototype demo.",
      "source": "campus_mode_sim"
    }
    ```

---

### 5. Campus Point Console (Hall Canteen / Drop Hub Operator KDS)
- **`GET /api/console/campus-point/{hall_id}`**
  - Response `200`: `CampusPointConsoleResponse`
- **`POST /api/console/wave/{wave_id}/arrive`**
  - Body (optional): `{ "hall_id"?: string, "measured_temp_c"?: number }`
  - Marks the wave `"arrived"` and updates its pending orders to `"arrived_at_hub"` so students can verify their 4-digit OTP at the counter.
  - Response `200`: `{ "wave_id": string, "status": "arrived", "arrived_at": string, "measured_temp_c": number, "orders_ready_count": number, "orders": CampusOrder[], "source": "campus_mode_sim" }`
- **`POST /api/console/order/{order_id}/status`**
  - Body: `{ "status": OrderStatus }`
  - Response `200`: `{ "order": CampusOrder, "source": "campus_mode_sim" }`
- **`POST /api/console/handoff/verify-otp`**
  - Body: `{ "otp": string, "order_id"?: string, "hall_id"?: string }`
  - Response `200` (on match):
    ```json
    {
      "verified": true,
      "order": { "...CampusOrder with status='handed_off'..." },
      "handoff_fee_credited_inr": 5,
      "hall_total_earnings_inr": 35,
      "message": "OTP verified! Parcel handed off and ₹5 credited to LBS Hall Night Canteen & Drop Hub.",
      "source": "campus_mode_sim"
    }
    ```
  - Response `400` (wrong OTP or already handed off): `{ "detail": "Invalid OTP or order already handed off." }`
- **`POST /api/console/handoff/rate`**
  - Body: `{ "order_id": string, "rating_temp": "hot" | "warm" | "cold", "wait_mins"?: number }`
  - Response `200`: `{ "order": CampusOrder, "total_ratings_count": number, "hot_ratings_count": number, "live_hot_rating_pct": number, "source": "campus_mode_sim" }`

---

### 6. Swiggy Ops, Modeled Unit Economics & 1-Click Demo Reset
- **`GET /api/ops/summary`**
  - Response `200`: `OpsSummaryResponse` (every modeled metric carries `is_modeled: true` plus explicit disclaimer; canonical illustrative defaults `R=₹180, H=₹5, S=₹60 → n*=4`; `live_hot_rating_pct` is `null` until real ratings are recorded).
- **`POST /api/demo/reset`**
  - Cleanly re-seeds SQLite back to deterministic demo defaults (`8:00 PM` Dinner Wave at `9/15`, `10:30 PM` Night Wave at `4/15`, fresh OTPs & clean rating telemetry) without clearing Swiggy MCP OAuth tokens.
  - Response `200`: `{ "reset": true, "message": string, "counts": Record<string, number>, "waves_summary": Array<{ id: string; orders_joined: number; current_fee_inr: number }>, "source": "campus_mode_sim" }`

---

### 7. AI Campus Concierge (Gemini + Live Swiggy MCP + Campus Mode Tools)
- **`POST /api/concierge/chat`**
  - Body:
    ```json
    {
      "message": "Hot Pizza Hut from Medinipur side for 3 in LBS under ₹900",
      "hall_id": "lbs",
      "time_slot": "evening",
      "budget_inr": 900,
      "veg_only": false,
      "history": []
    }
    ```
  - Response `200`: `ConciergeChatResponse`

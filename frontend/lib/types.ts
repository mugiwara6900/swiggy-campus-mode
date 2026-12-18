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

export type AppTab =
  | "express"
  | "eats"
  | "concierge"
  | "console"
  | "ops";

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
  id: string;
  code: string;
  name: string;
  campus_point_name: string;
  lat: number;
  lng: number;
  handoff_fee_inr: number;
  active_students: number;
  distance_to_main_gate_km: number;
  night_canteen_open: boolean;
}

export interface MenuItem {
  id: string;
  parent_id: string;
  name: string;
  price_inr: number;
  is_veg: boolean;
  protein_g: number;
  calories: number;
  prep_mins: number;
  tag: string;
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
  label: string;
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
  id: string;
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
  target_free_threshold: number;
  max_capacity: number;
  corridor_merged?: boolean;
  corridor_partner_hall?: string | null;
  current_fee_inr: number;
  solo_fee_inr: number;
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
  delivery_mode: string;
  pickup_otp: string;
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

export interface SwiggyExchangeCodeResponse {
  authenticated: boolean;
  message: string;
  expires_at: string | null;
  scopes: string[];
}

export interface McpToolInfo {
  vertical: "food" | "im" | "dineout";
  name: string;
  description: string;
  blocked: boolean;
}

export interface McpToolsListResponse {
  source: DataSource;
  is_live: boolean;
  tools: McpToolInfo[];
  blocked_tools: string[];
  latency_ms: number;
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
      run_cost_R_inr: number;
      handoff_fee_H_inr: number;
      solo_trip_cost_S_inr: number;
      min_orders_n: number;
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
    full_kgp_monthly_canteen_revenue_inr?: number;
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

export interface HallsResponse {
  halls: Hall[];
  default_hall_id: string;
  source: "campus_mode_sim";
}

export interface CampusEatsResponse {
  time_slot: TimeSlot;
  hall_id: string;
  outlets: CampusOutlet[];
  break_slots: BreakSlot[];
  instamart_addons: InstamartAddon[];
  source: "campus_mode_sim";
}

export interface ExpressWavesResponse {
  hall_id: string;
  hall: Hall;
  waves: ExpressWave[];
  fee_tiers: FeeTier[];
  instamart_addons: InstamartAddon[];
  source: "campus_mode_sim";
}

export interface JoinWaveRequest {
  hall_id: string;
  student_name: string;
  student_roll: string;
  items: CartItemInput[];
  instamart_addons: CartItemInput[];
  notes?: string;
}

export interface CorridorMergeResponse {
  merged: boolean;
  already_merged: boolean;
  wave: ExpressWave;
  corridor_label: string;
  partner_hall_code: string;
  previous_orders: number;
  new_orders: number;
  previous_fee_inr: number;
  new_fee_inr: number;
  worst_case_stop1_temp_c: number;
  cancellation_sla: string;
  message: string;
  source: "campus_mode_sim";
}

export interface JoinWaveResponse {
  order: CampusOrder;
  updated_wave: ExpressWave;
  fee_drop_triggered: boolean;
  previous_fee_inr: number;
  new_fee_inr: number;
  disclaimer: string;
  source: "campus_mode_sim";
}

export interface CampusEatsOrderRequest {
  hall_id: string;
  outlet_id: string;
  student_name: string;
  student_roll: string;
  pickup_slot: string;
  delivery_mode: "skip_queue_pickup" | "cross_hall_drop";
  items: CartItemInput[];
  instamart_addons: CartItemInput[];
  notes?: string;
}

export interface CampusEatsOrderResponse {
  order: CampusOrder;
  estimated_ready_mins: number;
  time_saved_mins: number;
  disclaimer: string;
  source: "campus_mode_sim";
}

export interface WaveArriveResponse {
  wave_id: string;
  status: "arrived";
  arrived_at: string;
  measured_temp_c: number;
  orders_ready_count: number;
  orders: CampusOrder[];
  source: "campus_mode_sim";
}

export interface VerifyOtpResponse {
  verified: boolean;
  order: CampusOrder;
  handoff_fee_credited_inr: number;
  hall_total_earnings_inr: number;
  message: string;
  source: "campus_mode_sim";
}

export interface RateHandoffResponse {
  order: CampusOrder;
  total_ratings_count: number;
  hot_ratings_count: number;
  live_hot_rating_pct: number;
  source: "campus_mode_sim";
}

// Local UI Cart model supporting both Express Waves and Campus Eats + Instamart add-ons
export interface LocalCartItem extends CartItemInput {
  channel: "express_wave" | "campus_eats";
  wave_id?: string;
  wave_name?: string;
  outlet_id?: string;
  outlet_name?: string;
  pickup_slot?: string;
  delivery_mode?: "skip_queue_pickup" | "cross_hall_drop";
}

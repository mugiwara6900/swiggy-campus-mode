import {
  mockAuthStatus,
  mockConcierge,
  mockConsole,
  mockEats,
  mockHalls,
  mockHealth,
  mockJoinWave,
  mockOpsSummary,
  mockPlaceEatsOrder,
  mockUpdateOrderStatus,
  mockVerifyOtp,
  mockWaveArrive,
  mockWaves,
} from "./mockData";
import type {
  CampusEatsOrderRequest,
  CampusEatsOrderResponse,
  CampusEatsResponse,
  CampusOrder,
  CampusPointConsoleResponse,
  ConciergeChatResponse,
  CorridorMergeResponse,
  ExpressWavesResponse,
  HallsResponse,
  HealthResponse,
  JoinWaveRequest,
  JoinWaveResponse,
  McpProxyResponse,
  McpToolsListResponse,
  OpsSummaryResponse,
  OrderStatus,
  RateHandoffResponse,
  SwiggyAuthStartResponse,
  SwiggyAuthStatusResponse,
  SwiggyExchangeCodeResponse,
  TimeSlot,
  VerifyOtpResponse,
  WaveArriveResponse,
} from "./types";

export const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000"
).replace(/\/+$/, "");

let backendOnline = true;

export function isBackendOnline(): boolean {
  return backendOnline;
}

async function apiFetch<T>(
  path: string,
  options?: RequestInit,
  timeoutMs = 8000
): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      signal: controller.signal,
      headers: {
        "Content-Type": "application/json",
        ...(options?.headers || {}),
      },
    });
    if (!res.ok) {
      let detail = `Request failed (${res.status})`;
      try {
        const errBody = await res.json();
        if (errBody?.detail) detail = String(errBody.detail);
      } catch {
        // ignore JSON parse error
      }
      backendOnline = true;
      throw new ApiHttpError(res.status, detail);
    }
    backendOnline = true;
    return (await res.json()) as T;
  } catch (err) {
    if (err instanceof ApiHttpError) {
      throw err;
    }
    backendOnline = false;
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

export class ApiHttpError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
    this.name = "ApiHttpError";
  }
}

export async function fetchHealth(): Promise<{ data: HealthResponse; offline: boolean }> {
  try {
    const data = await apiFetch<HealthResponse>("/api/health", undefined, 4000);
    return { data, offline: false };
  } catch {
    return { data: mockHealth(), offline: true };
  }
}

export async function fetchAuthStatus(): Promise<SwiggyAuthStatusResponse> {
  try {
    return await apiFetch<SwiggyAuthStatusResponse>("/api/auth/swiggy/status", undefined, 4000);
  } catch {
    return mockAuthStatus();
  }
}

export async function startSwiggyAuth(redirectUri?: string): Promise<SwiggyAuthStartResponse> {
  return apiFetch<SwiggyAuthStartResponse>(
    "/api/auth/swiggy/start",
    {
      method: "POST",
      body: JSON.stringify(redirectUri ? { redirect_uri: redirectUri } : {}),
    },
    12000
  );
}

export async function exchangeSwiggyCode(payload: {
  callback_url?: string;
  code?: string;
  state?: string;
}): Promise<SwiggyExchangeCodeResponse> {
  return apiFetch<SwiggyExchangeCodeResponse>(
    "/api/auth/swiggy/exchange-code",
    {
      method: "POST",
      body: JSON.stringify(payload),
    },
    12000
  );
}

export async function logoutSwiggyAuth(): Promise<{ authenticated: boolean; message: string }> {
  return apiFetch<{ authenticated: boolean; message: string }>("/api/auth/swiggy/logout", {
    method: "POST",
  });
}

export async function fetchMcpTools(vertical: "food" | "im" | "dineout" | "all" = "all"): Promise<McpToolsListResponse> {
  try {
    return await apiFetch<McpToolsListResponse>(`/api/mcp/tools?vertical=${vertical}`, undefined, 8000);
  } catch {
    return {
      source: "campus_fallback",
      is_live: false,
      blocked_tools: ["place_food_order", "checkout", "confirm_order"],
      latency_ms: 0,
      tools: [
        { vertical: "food", name: "get_addresses", description: "Fetch saved Swiggy delivery addresses", blocked: false },
        { vertical: "food", name: "search_restaurants", description: "Search live Swiggy restaurants near campus", blocked: false },
        { vertical: "food", name: "get_restaurant_menu", description: "Retrieve restaurant menu & item prices", blocked: false },
        { vertical: "food", name: "update_food_cart", description: "Add/update items in Swiggy cart preview", blocked: false },
        { vertical: "food", name: "place_food_order", description: "HARD-BLOCKED: COD-only non-cancellable guard", blocked: true },
        { vertical: "im", name: "search_products", description: "Search Instamart snacks & drinks for same-wave add-on", blocked: false },
        { vertical: "im", name: "checkout", description: "HARD-BLOCKED: Safety guard enabled", blocked: true },
      ],
    };
  }
}

export async function syncSwiggyFoodCartPreview(payload: {
  action: "add" | "update" | "clear" | "preview";
  restaurant_id?: string;
  item_id?: string;
  item_name?: string;
  quantity?: number;
  price_inr?: number;
}): Promise<McpProxyResponse<{ items: unknown[]; subtotal_inr: number; can_place_real_order: false; safety_note: string }>> {
  return apiFetch("/api/mcp/food/cart", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function searchInstamartMcp(
  query = "cold drink snacks"
): Promise<McpProxyResponse<{ products: import("./types").InstamartAddon[] }>> {
  return apiFetch("/api/mcp/im/search", {
    method: "POST",
    body: JSON.stringify({ query }),
  });
}

export async function fetchHalls(): Promise<HallsResponse> {
  try {
    return await apiFetch<HallsResponse>("/api/campus/halls");
  } catch {
    return mockHalls();
  }
}

export async function fetchCampusEats(timeSlot: TimeSlot, hallId: string): Promise<CampusEatsResponse> {
  try {
    return await apiFetch<CampusEatsResponse>(
      `/api/campus/eats?time_slot=${encodeURIComponent(timeSlot)}&hall_id=${encodeURIComponent(hallId)}`
    );
  } catch {
    return mockEats(timeSlot, hallId);
  }
}

export async function fetchExpressWaves(
  hallId: string,
  timeSlot?: TimeSlot
): Promise<ExpressWavesResponse> {
  try {
    const qs = new URLSearchParams({ hall_id: hallId });
    if (timeSlot) qs.set("time_slot", timeSlot);
    return await apiFetch<ExpressWavesResponse>(`/api/campus/express/waves?${qs.toString()}`);
  } catch {
    return mockWaves(hallId, timeSlot);
  }
}

export async function triggerCorridorMerge(
  waveId: string,
  hallId: string
): Promise<CorridorMergeResponse> {
  return apiFetch<CorridorMergeResponse>(
    `/api/campus/express/waves/${encodeURIComponent(waveId)}/corridor-merge`,
    {
      method: "POST",
      body: JSON.stringify({ hall_id: hallId }),
    }
  );
}

export async function joinExpressWave(
  waveId: string,
  payload: JoinWaveRequest
): Promise<JoinWaveResponse> {
  try {
    return await apiFetch<JoinWaveResponse>(`/api/campus/express/waves/${encodeURIComponent(waveId)}/join`, {
      method: "POST",
      body: JSON.stringify(payload),
    });
  } catch (err) {
    if (err instanceof ApiHttpError) throw err;
    return mockJoinWave(waveId, payload);
  }
}

export async function placeCampusEatsOrder(
  payload: CampusEatsOrderRequest
): Promise<CampusEatsOrderResponse> {
  try {
    return await apiFetch<CampusEatsOrderResponse>("/api/campus/eats/order", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  } catch (err) {
    if (err instanceof ApiHttpError) throw err;
    return mockPlaceEatsOrder(payload);
  }
}

export async function fetchCampusPointConsole(hallId: string): Promise<CampusPointConsoleResponse> {
  try {
    return await apiFetch<CampusPointConsoleResponse>(
      `/api/console/campus-point/${encodeURIComponent(hallId)}`
    );
  } catch {
    return mockConsole(hallId);
  }
}

export async function markWaveArrived(
  waveId: string,
  hallId?: string,
  measuredTempC?: number
): Promise<WaveArriveResponse> {
  try {
    return await apiFetch<WaveArriveResponse>(`/api/console/wave/${encodeURIComponent(waveId)}/arrive`, {
      method: "POST",
      body: JSON.stringify({
        ...(hallId ? { hall_id: hallId } : {}),
        ...(measuredTempC !== undefined ? { measured_temp_c: measuredTempC } : {}),
      }),
    });
  } catch (err) {
    if (err instanceof ApiHttpError) throw err;
    return mockWaveArrive(waveId);
  }
}

export async function updateConsoleOrderStatus(
  orderId: string,
  status: OrderStatus
): Promise<{ order: CampusOrder; source: "campus_mode_sim" }> {
  try {
    return await apiFetch<{ order: CampusOrder; source: "campus_mode_sim" }>(
      `/api/console/order/${encodeURIComponent(orderId)}/status`,
      {
        method: "POST",
        body: JSON.stringify({ status }),
      }
    );
  } catch (err) {
    if (err instanceof ApiHttpError) throw err;
    return mockUpdateOrderStatus(orderId, status);
  }
}

export async function verifyHandoffOtp(payload: {
  otp: string;
  order_id?: string;
  hall_id?: string;
}): Promise<VerifyOtpResponse> {
  try {
    return await apiFetch<VerifyOtpResponse>("/api/console/handoff/verify-otp", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  } catch (err) {
    if (err instanceof ApiHttpError) throw err;
    return mockVerifyOtp(payload.otp, payload.order_id, payload.hall_id);
  }
}

export async function rateHandoff(payload: {
  order_id: string;
  rating_temp: "hot" | "warm" | "cold";
  wait_mins?: number;
}): Promise<RateHandoffResponse> {
  try {
    return await apiFetch<RateHandoffResponse>("/api/console/handoff/rate", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  } catch (err) {
    if (err instanceof ApiHttpError) throw err;
    return {
      order: mockConsole("lbs").wave_orders[0],
      total_ratings_count: 1,
      hot_ratings_count: payload.rating_temp === "hot" ? 1 : 0,
      live_hot_rating_pct: payload.rating_temp === "hot" ? 100 : 0,
      source: "campus_mode_sim",
    };
  }
}

export async function fetchOpsSummary(): Promise<OpsSummaryResponse> {
  try {
    return await apiFetch<OpsSummaryResponse>("/api/ops/summary");
  } catch {
    return mockOpsSummary();
  }
}

export async function resetDemoState(): Promise<{
  reset: boolean;
  message: string;
  source: "campus_mode_sim";
}> {
  try {
    return await apiFetch<{
      reset: boolean;
      message: string;
      source: "campus_mode_sim";
    }>("/api/demo/reset", { method: "POST" });
  } catch {
    return {
      reset: true,
      message: "Offline demo state reset cleanly.",
      source: "campus_mode_sim",
    };
  }
}

export async function sendConciergeChat(payload: {
  message: string;
  hall_id: string;
  time_slot: TimeSlot;
  budget_inr?: number;
  veg_only?: boolean;
  history?: Array<{ role: "user" | "assistant"; content: string }>;
}): Promise<ConciergeChatResponse> {
  try {
    return await apiFetch<ConciergeChatResponse>(
      "/api/concierge/chat",
      {
        method: "POST",
        body: JSON.stringify(payload),
      },
      25000
    );
  } catch (err) {
    if (err instanceof ApiHttpError) throw err;
    return mockConcierge(payload.message, payload.hall_id, payload.time_slot);
  }
}

"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { AiConciergeTab } from "@/components/AiConciergeTab";
import { CampusEatsTab } from "@/components/CampusEatsTab";
import { CampusExpressTab } from "@/components/CampusExpressTab";
import {
  CampusPointConsoleTab,
  type PostPickupRating,
} from "@/components/CampusPointConsoleTab";
import { CartDrawer } from "@/components/CartDrawer";
import { SwiggyOAuthModal } from "@/components/SwiggyOAuthModal";
import { SwiggyOpsTab } from "@/components/SwiggyOpsTab";
import { TopCommandShell } from "@/components/TopCommandShell";
import {
  fetchAuthStatus,
  fetchCampusEats,
  fetchCampusPointConsole,
  fetchExpressWaves,
  fetchHalls,
  fetchHealth,
  fetchOpsSummary,
  resetDemoState,
  searchInstamartMcp,
  triggerCorridorMerge,
} from "@/lib/api";
import { MOCK_HALLS } from "@/lib/mockData";
import type {
  AppTab,
  BreakSlot,
  CampusOrder,
  CampusOutlet,
  CampusPointConsoleResponse,
  CartItemInput,
  ConciergeRecommendation,
  ExpressRestaurant,
  ExpressWave,
  FeeTier,
  Hall,
  InstamartAddon,
  LocalCartItem,
  MenuItem,
  OpsSummaryResponse,
  SwiggyAuthStatusResponse,
  TimeSlot,
} from "@/lib/types";

const DEFAULT_AUTH_STATUS: SwiggyAuthStatusResponse = {
  authenticated: false,
  client_registered: false,
  redirect_uri: "http://localhost:3000/callback",
  expires_at: null,
  scopes: ["mcp:tools", "mcp:resources", "mcp:prompts"],
  session_ids: {},
  blocked_tools: ["place_food_order", "checkout", "confirm_order"],
  last_error: null,
};

export default function SwiggyCampusModePage() {
  // Core navigation & demo context
  const [activeTab, setActiveTab] = useState<AppTab>("express");
  const [timeSlot, setTimeSlot] = useState<TimeSlot>("evening");
  const [halls, setHalls] = useState<Hall[]>(MOCK_HALLS);
  const [selectedHallId, setSelectedHallId] = useState<string>("lbs");

  // Backend & Auth state
  const [backendOffline, setBackendOffline] = useState<boolean>(false);
  const [authStatus, setAuthStatus] = useState<SwiggyAuthStatusResponse>(DEFAULT_AUTH_STATUS);
  const [authModalOpen, setAuthModalOpen] = useState<boolean>(false);

  // Domain data state
  const [waves, setWaves] = useState<ExpressWave[]>([]);
  const [selectedWaveId, setSelectedWaveId] = useState<string>("wave-dinner-730pm");
  const [feeTiers, setFeeTiers] = useState<FeeTier[]>([]);
  const [instamartAddons, setInstamartAddons] = useState<InstamartAddon[]>([]);
  const [eatsOutlets, setEatsOutlets] = useState<CampusOutlet[]>([]);
  const [breakSlots, setBreakSlots] = useState<BreakSlot[]>([]);
  const [consoleData, setConsoleData] = useState<CampusPointConsoleResponse | null>(null);
  const [consoleLoading, setConsoleLoading] = useState<boolean>(false);
  const [opsData, setOpsData] = useState<OpsSummaryResponse | null>(null);

  // Persistent Cart & Demo UX helpers
  const [cartOpen, setCartOpen] = useState<boolean>(false);
  const [cartItems, setCartItems] = useState<LocalCartItem[]>([]);
  const [instamartCart, setInstamartCart] = useState<CartItemInput[]>([]);
  const [prefillOtp, setPrefillOtp] = useState<string | null>(null);
  const [feeDropBanner, setFeeDropBanner] = useState<{
    waveName: string;
    previousFee: number;
    newFee: number;
    ordersJoined: number;
  } | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [sessionRatings, setSessionRatings] = useState<PostPickupRating[]>([]);
  const [resettingDemo, setResettingDemo] = useState<boolean>(false);
  const [mergingWaveId, setMergingWaveId] = useState<string | null>(null);

  const selectedHall = useMemo(
    () => halls.find((h) => h.id === selectedHallId) ?? halls[0] ?? MOCK_HALLS[0],
    [halls, selectedHallId]
  );

  const activeWave = useMemo(
    () => waves.find((w) => w.id === selectedWaveId) ?? waves[0] ?? null,
    [waves, selectedWaveId]
  );

  // Resolve cart's actual wave so switching waves on Tab 1 never misdisplays cart's wave fee
  const cartWave = useMemo(() => {
    if (cartItems.length > 0 && cartItems[0].channel === "express_wave" && cartItems[0].wave_id) {
      return waves.find((w) => w.id === cartItems[0].wave_id) ?? activeWave;
    }
    return activeWave;
  }, [waves, cartItems, activeWave]);

  function showToast(msg: string) {
    setToast(msg);
    setTimeout(() => {
      setToast((curr) => (curr === msg ? null : curr));
    }, 3200);
  }

  // Initial load: health, halls, auth status
  useEffect(() => {
    async function bootstrap() {
      const [healthRes, hallsRes, authRes] = await Promise.all([
        fetchHealth(),
        fetchHalls(),
        fetchAuthStatus(),
      ]);
      setBackendOffline(healthRes.offline);
      if (hallsRes.halls.length > 0) {
        setHalls(hallsRes.halls);
      }
      setAuthStatus(authRes);
    }
    bootstrap();
  }, []);

  // Load waves & eats whenever hall or timeSlot changes (and fetch live Instamart add-ons when MCP is authenticated)
  const refreshMarketplace = useCallback(async () => {
    const [wavesRes, eatsRes] = await Promise.all([
      fetchExpressWaves(selectedHallId, timeSlot),
      fetchCampusEats(timeSlot, selectedHallId),
    ]);
    setWaves(wavesRes.waves);
    setFeeTiers(wavesRes.fee_tiers);
    setEatsOutlets(eatsRes.outlets);
    setBreakSlots(eatsRes.break_slots);

    let addons = wavesRes.instamart_addons;
    if (authStatus.authenticated) {
      try {
        const liveIm = await searchInstamartMcp("cold drink snacks");
        if (liveIm.data?.products && liveIm.data.products.length > 0) {
          addons = liveIm.data.products.map((p) => ({
            ...p,
            source: liveIm.source,
          }));
        }
      } catch {
        // fallback cleanly to simulated wave instamart_addons (source: "campus_mode_sim")
      }
    }
    setInstamartAddons(addons);

    // Align selected wave to current timeSlot automatically
    const slotMatch = wavesRes.waves.find((w) => w.time_slot === timeSlot);
    if (slotMatch) {
      setSelectedWaveId(slotMatch.id);
    } else if (wavesRes.waves.length > 0) {
      setSelectedWaveId(wavesRes.waves[0].id);
    }
  }, [selectedHallId, timeSlot, authStatus.authenticated]);

  useEffect(() => {
    refreshMarketplace();
  }, [refreshMarketplace]);

  // Load Campus Point Console & Ops Summary
  const refreshConsoleAndOps = useCallback(async () => {
    setConsoleLoading(true);
    try {
      const [consoleRes, opsRes] = await Promise.all([
        fetchCampusPointConsole(selectedHallId),
        fetchOpsSummary(),
      ]);
      setConsoleData(consoleRes);
      setOpsData(opsRes);
    } finally {
      setConsoleLoading(false);
    }
  }, [selectedHallId]);

  useEffect(() => {
    refreshConsoleAndOps();
  }, [refreshConsoleAndOps]);

  // Cart manipulation handlers
  function handleAddWaveItem(
    wave: ExpressWave,
    restaurant: ExpressRestaurant,
    item: MenuItem
  ) {
    setCartItems((prev) => {
      // If switching from Campus Eats to Express Wave or another wave, replace cleanly
      const sameChannel =
        prev.length === 0 ||
        (prev[0].channel === "express_wave" && prev[0].wave_id === wave.id);
      const base = sameChannel ? prev : [];
      const existing = base.find((i) => i.item_id === item.id);
      if (existing) {
        return base.map((i) =>
          i.item_id === item.id ? { ...i, quantity: i.quantity + 1 } : i
        );
      }
      return [
        ...base,
        {
          item_id: item.id,
          name: item.name,
          quantity: 1,
          price_inr: item.price_inr,
          restaurant_name: restaurant.name,
          is_veg: item.is_veg,
          channel: "express_wave",
          wave_id: wave.id,
          wave_name: wave.name,
        },
      ];
    });
    showToast(`Added ${item.name} to ${wave.name}`);
  }

  function handleAddEatsItem(
    outlet: CampusOutlet,
    item: MenuItem,
    pickupSlot: string,
    deliveryMode: "skip_queue_pickup" | "cross_hall_drop"
  ) {
    setCartItems((prev) => {
      const sameOutlet =
        prev.length === 0 ||
        (prev[0].channel === "campus_eats" && prev[0].outlet_id === outlet.id);
      const base = sameOutlet ? prev : [];
      const existing = base.find((i) => i.item_id === item.id);
      if (existing) {
        return base.map((i) =>
          i.item_id === item.id ? { ...i, quantity: i.quantity + 1 } : i
        );
      }
      return [
        ...base,
        {
          item_id: item.id,
          name: item.name,
          quantity: 1,
          price_inr: item.price_inr,
          restaurant_name: outlet.name,
          is_veg: item.is_veg,
          channel: "campus_eats",
          outlet_id: outlet.id,
          outlet_name: outlet.name,
          pickup_slot: pickupSlot,
          delivery_mode: deliveryMode,
        },
      ];
    });
    showToast(`Added ${item.name} (${outlet.name}) to pre-order cart`);
  }

  function handleAddRecommendationToCart(rec: ConciergeRecommendation) {
    const venueName =
      rec.subtitle.split(" • ")[0]?.trim() || rec.subtitle || rec.title;
    const itemName = rec.item_name || rec.title;

    if (rec.channel === "campus_eats") {
      setCartItems([
        {
          item_id: rec.item_id || rec.id,
          name: itemName,
          quantity: 1,
          price_inr: rec.price_inr,
          restaurant_name: venueName,
          is_veg: true,
          channel: "campus_eats",
          outlet_id: rec.outlet_id || "eats-tikka",
          outlet_name: venueName,
          pickup_slot: timeSlot === "night" ? "Immediate Skip-Queue Pickup" : "12:00 PM Nalanda Break",
          delivery_mode: "skip_queue_pickup",
        },
      ]);
      setCartOpen(true);
      showToast(`Loaded ${itemName} (${venueName}) into Campus Eats Cart`);
      return;
    }

    const waveId = rec.wave_id || activeWave?.id || "wave-dinner-730pm";
    const waveMatch = waves.find((w) => w.id === waveId) ?? activeWave;
    setCartItems([
      {
        item_id: rec.item_id || rec.id,
        name: itemName,
        quantity: 1,
        price_inr: rec.price_inr,
        restaurant_name: venueName,
        is_veg: true,
        channel: "express_wave",
        wave_id: waveId,
        wave_name: waveMatch?.name || "8:00 PM Dinner Express (Hall Pickup)",
      },
    ]);
    setCartOpen(true);
    showToast(`Loaded ${itemName} (${venueName}) into Campus Express Cart`);
  }

  function handleUpdateCartQty(itemId: string, delta: number) {
    setCartItems((prev) =>
      prev
        .map((i) =>
          i.item_id === itemId ? { ...i, quantity: i.quantity + delta } : i
        )
        .filter((i) => i.quantity > 0)
    );
  }

  function handleAddInstamartAddon(addon: InstamartAddon) {
    setInstamartCart((prev) => {
      const existing = prev.find((i) => i.item_id === addon.id);
      if (existing) {
        return prev.map((i) =>
          i.item_id === addon.id ? { ...i, quantity: i.quantity + 1 } : i
        );
      }
      return [
        ...prev,
        {
          item_id: addon.id,
          name: addon.name,
          quantity: 1,
          price_inr: addon.price_inr,
          restaurant_name: "Swiggy Instamart",
          is_veg: true,
        },
      ];
    });
    showToast(`Added ${addon.name} via Instamart (₹0 extra delivery fee)`);
  }

  function handleUpdateAddonQty(itemId: string, delta: number) {
    setInstamartCart((prev) =>
      prev
        .map((i) =>
          i.item_id === itemId ? { ...i, quantity: i.quantity + delta } : i
        )
        .filter((i) => i.quantity > 0)
    );
  }

  function handleClearCart() {
    setCartItems([]);
    setInstamartCart([]);
  }

  async function handleResetDemo() {
    if (resettingDemo) return;
    setResettingDemo(true);
    try {
      await resetDemoState();
      setCartItems([]);
      setInstamartCart([]);
      setFeeDropBanner(null);
      setPrefillOtp(null);
      setSessionRatings([]);
      setSelectedHallId("lbs");
      setTimeSlot("evening");
      setSelectedWaveId("wave-dinner-730pm");
      await Promise.all([refreshMarketplace(), refreshConsoleAndOps()]);
      showToast("Demo reset! 8 PM Dinner Wave restored to 9/15 & clean OTPs.");
    } finally {
      setResettingDemo(false);
    }
  }

  async function handleCorridorMerge(waveId: string) {
    if (mergingWaveId) return;
    setMergingWaveId(waveId);
    try {
      const res = await triggerCorridorMerge(waveId, selectedHallId);
      if (res.wave) {
        setWaves((prev) => prev.map((w) => (w.id === res.wave.id ? res.wave : w)));
      }
      if (res.new_fee_inr < res.previous_fee_inr && res.wave) {
        setFeeDropBanner({
          waveName: `${res.wave.name} (${res.corridor_label})`,
          previousFee: res.previous_fee_inr,
          newFee: res.new_fee_inr,
          ordersJoined: res.new_orders,
        });
      }
      await refreshConsoleAndOps();
      showToast(res.message);
    } catch {
      showToast("Corridor Merge simulation requires FastAPI backend.");
    } finally {
      setMergingWaveId(null);
    }
  }

  function handleOrderConfirmed(result: {
    order: CampusOrder;
    updatedWave?: ExpressWave;
    feeDropTriggered?: boolean;
    previousFeeInr?: number;
    newFeeInr?: number;
  }) {
    if (result.updatedWave) {
      const updated = result.updatedWave;
      setWaves((prev) => prev.map((w) => (w.id === updated.id ? updated : w)));
    }
    if (
      result.feeDropTriggered &&
      result.updatedWave &&
      result.previousFeeInr !== undefined &&
      result.newFeeInr !== undefined
    ) {
      setFeeDropBanner({
        waveName: result.updatedWave.name,
        previousFee: result.previousFeeInr,
        newFee: result.newFeeInr,
        ordersJoined: result.updatedWave.orders_joined,
      });
    }
    refreshMarketplace();
    refreshConsoleAndOps();
  }

  const totalCartCount =
    cartItems.reduce((s, i) => s + i.quantity, 0) +
    instamartCart.reduce((s, i) => s + i.quantity, 0);
  const totalCartSubtotal =
    cartItems.reduce((s, i) => s + i.price_inr * i.quantity, 0) +
    instamartCart.reduce((s, i) => s + i.price_inr * i.quantity, 0);

  const pendingConsoleCount =
    (consoleData?.stats.pending_handoffs ?? 0) +
    (consoleData?.stats.active_eats_queue ?? 0);

  return (
    <div className="min-h-screen flex flex-col bg-swiggy-cream">
      <TopCommandShell
        halls={halls}
        selectedHall={selectedHall}
        onSelectHall={(id) => {
          setSelectedHallId(id);
          const hallObj = halls.find((h) => h.id === id);
          if (hallObj) showToast(`Switched Campus Point to ${hallObj.code} Hall`);
        }}
        timeSlot={timeSlot}
        onSelectTimeSlot={(slot) => {
          setTimeSlot(slot);
          showToast(
            slot === "day"
              ? "Demo Clock: 12:15 PM Class Break (Daytime Hubs + 1 PM Wave)"
              : slot === "evening"
                ? "Demo Clock: 7:10 PM Dinner Wave (8:00 PM Hall Pickup)"
                : "Demo Clock: 11:30 PM Late Night (Hall Night Canteens Open)"
          );
        }}
        activeTab={activeTab}
        onSelectTab={(tab) => {
          setActiveTab(tab);
          if (tab === "console" || tab === "ops") {
            refreshConsoleAndOps();
          }
        }}
        authStatus={authStatus}
        onOpenAuthModal={() => setAuthModalOpen(true)}
        cartCount={totalCartCount}
        cartSubtotal={totalCartSubtotal}
        onOpenCart={() => setCartOpen(true)}
        backendOffline={backendOffline}
        pendingConsoleOrders={pendingConsoleCount}
        onResetDemo={handleResetDemo}
        resettingDemo={resettingDemo}
      />

      {/* Main Content Container */}
      <main className="mx-auto w-full max-w-[1400px] flex-1 px-4 py-6 sm:px-6">
        {activeTab === "express" && (
          <CampusExpressTab
            hall={selectedHall}
            waves={waves}
            selectedWaveId={selectedWaveId}
            onSelectWave={setSelectedWaveId}
            feeTiers={feeTiers}
            instamartAddons={instamartAddons}
            cartItems={cartItems}
            instamartCart={instamartCart}
            onAddWaveItem={handleAddWaveItem}
            onUpdateCartQty={handleUpdateCartQty}
            onAddInstamartAddon={handleAddInstamartAddon}
            onUpdateAddonQty={handleUpdateAddonQty}
            onOpenCart={() => setCartOpen(true)}
            feeDropBanner={feeDropBanner}
            onDismissFeeDrop={() => setFeeDropBanner(null)}
            onTriggerCorridorMerge={handleCorridorMerge}
            mergingWaveId={mergingWaveId}
          />
        )}

        {activeTab === "eats" && (
          <CampusEatsTab
            hall={selectedHall}
            timeSlot={timeSlot}
            onSelectTimeSlot={setTimeSlot}
            outlets={eatsOutlets}
            breakSlots={breakSlots}
            instamartAddons={instamartAddons}
            cartItems={cartItems}
            instamartCart={instamartCart}
            onAddEatsItem={handleAddEatsItem}
            onUpdateCartQty={handleUpdateCartQty}
            onAddInstamartAddon={handleAddInstamartAddon}
          />
        )}

        {activeTab === "concierge" && (
          <AiConciergeTab
            hall={selectedHall}
            timeSlot={timeSlot}
            mcpAuthenticated={authStatus.authenticated}
            onOpenAuthModal={() => setAuthModalOpen(true)}
            onAddRecommendationToCart={handleAddRecommendationToCart}
          />
        )}

        {activeTab === "console" && (
          <CampusPointConsoleTab
            consoleData={consoleData}
            loading={consoleLoading}
            onRefresh={refreshConsoleAndOps}
            prefillOtp={prefillOtp}
            onClearPrefillOtp={() => setPrefillOtp(null)}
            onRatingSubmitted={(rating) => {
              setSessionRatings((prev) => [rating, ...prev]);
              showToast(`Logged ${rating.temp} food & ${rating.wait} pickup wait to Swiggy Ops!`);
            }}
          />
        )}

        {activeTab === "ops" && (
          <SwiggyOpsTab opsData={opsData} sessionRatings={sessionRatings} />
        )}
      </main>

      {/* Subtle Brand Compliance Footer */}
      <footer className="border-t border-swiggy-border bg-white/80 py-3">
        <div className="mx-auto flex max-w-[1400px] flex-wrap items-center justify-between gap-2 px-4 text-[11px] text-swiggy-ink-muted sm:px-6">
          <div>
            <strong className="text-swiggy-ink">Swiggy Campus Mode</strong> • Powered by Swiggy MCP • Prototype by{" "}
            <strong className="text-swiggy-ink">Team Sarvottam Munchies (IIT Kharagpur)</strong> for Swiggy Food for Thought 2.0
          </div>
          <div className="font-mono text-[10px]">
            Green = Live Swiggy MCP • Amber = Campus Mode Simulation • Real COD Checkout Hard-Blocked
          </div>
        </div>
      </footer>

      {/* Floating Toast */}
      {toast && (
        <div className="fixed bottom-5 left-1/2 z-50 w-max max-w-[calc(100vw-2rem)] -translate-x-1/2 rounded-full bg-swiggy-ink px-4 py-2 text-center text-xs font-bold text-white shadow-xl border border-white/10 animate-fade-up">
          {toast}
        </div>
      )}

      {/* Swiggy MCP OAuth Modal */}
      <SwiggyOAuthModal
        open={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        authStatus={authStatus}
        onAuthChanged={(status) => {
          setAuthStatus(status);
          if (status.authenticated) {
            showToast("Connected to Live Swiggy MCP!");
          }
        }}
        backendOffline={backendOffline}
      />

      {/* Persistent Cart & Simulated Checkout Drawer */}
      <CartDrawer
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        selectedHall={selectedHall}
        activeWave={cartWave}
        cartItems={cartItems}
        instamartItems={instamartCart}
        suggestedAddons={instamartAddons}
        onUpdateQty={handleUpdateCartQty}
        onUpdateAddonQty={handleUpdateAddonQty}
        onAddAddon={handleAddInstamartAddon}
        onClearCart={handleClearCart}
        onOrderConfirmed={handleOrderConfirmed}
        onJumpToConsole={(otp) => {
          setPrefillOtp(otp);
          setActiveTab("console");
          refreshConsoleAndOps();
        }}
        mcpAuthenticated={authStatus.authenticated}
      />
    </div>
  );
}

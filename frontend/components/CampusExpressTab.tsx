"use client";

import React, { useEffect, useState } from "react";
import {
  Check,
  Clock,
  Flame,
  GitMerge,
  Loader2,
  MapPin,
  Minus,
  PartyPopper,
  Plus,
  Share2,
  ShieldCheck,
  Sparkles,
  Star,
  Thermometer,
  Users,
  Zap,
} from "lucide-react";
import type {
  CartItemInput,
  ExpressRestaurant,
  ExpressWave,
  FeeTier,
  Hall,
  InstamartAddon,
  LocalCartItem,
  MenuItem,
} from "@/lib/types";
import { cn, formatCountdown, formatINR } from "@/lib/utils";
import { ProvenanceBadge, VegBadge } from "./ProvenanceBadge";
import { ThermalCurveCard } from "./ThermalCurveCard";

interface CampusExpressTabProps {
  hall: Hall;
  waves: ExpressWave[];
  selectedWaveId: string;
  onSelectWave: (waveId: string) => void;
  feeTiers: FeeTier[];
  instamartAddons: InstamartAddon[];
  cartItems: LocalCartItem[];
  instamartCart: CartItemInput[];
  onAddWaveItem: (wave: ExpressWave, restaurant: ExpressRestaurant, item: MenuItem) => void;
  onUpdateCartQty: (itemId: string, delta: number) => void;
  onAddInstamartAddon: (addon: InstamartAddon) => void;
  onUpdateAddonQty: (itemId: string, delta: number) => void;
  onOpenCart: () => void;
  feeDropBanner: {
    waveName: string;
    previousFee: number;
    newFee: number;
    ordersJoined: number;
  } | null;
  onDismissFeeDrop: () => void;
  onTriggerCorridorMerge?: (waveId: string) => Promise<void>;
  mergingWaveId?: string | null;
}

export function CampusExpressTab({
  hall,
  waves,
  selectedWaveId,
  onSelectWave,
  feeTiers,
  instamartAddons,
  cartItems,
  instamartCart,
  onAddWaveItem,
  onUpdateCartQty,
  onAddInstamartAddon,
  onUpdateAddonQty,
  onOpenCart,
  feeDropBanner,
  onDismissFeeDrop,
  onTriggerCorridorMerge,
  mergingWaveId = null,
}: CampusExpressTabProps) {
  const activeWave = waves.find((w) => w.id === selectedWaveId) ?? waves[0] ?? null;

  // Live ticking countdowns per wave
  const [countdowns, setCountdowns] = useState<Record<string, number>>({});
  const [copiedInvite, setCopiedInvite] = useState(false);

  useEffect(() => {
    const initial: Record<string, number> = {};
    for (const w of waves) {
      initial[w.id] = w.cutoff_countdown_secs;
    }
    setCountdowns(initial);
  }, [waves]);

  useEffect(() => {
    const interval = setInterval(() => {
      setCountdowns((prev) => {
        const next: Record<string, number> = {};
        for (const key of Object.keys(prev)) {
          next[key] = Math.max(0, prev[key] - 1);
        }
        return next;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  if (!activeWave) {
    return (
      <div className="rounded-3xl border border-swiggy-border bg-white p-10 text-center text-sm text-swiggy-ink-muted">
        Loading Campus Express Waves for IIT Kharagpur…
      </div>
    );
  }

  const corridorPartnerMap: Record<string, string> = {
    lbs: "MMM",
    mmm: "LBS",
    snig: "MT",
    mt: "SNIG",
    patel: "Azad",
    azad: "Patel",
    nehru: "LLR",
    llr: "Nehru",
    rp: "BRH",
    brh: "RP",
  };
  const partnerHallCode =
    activeWave.corridor_partner_hall || corridorPartnerMap[hall.id] || "MMM";

  const worstCaseStop1C = Number(
    (
      activeWave.thermal.ambient_c +
      (activeWave.thermal.cook_finish_c - activeWave.thermal.ambient_c) *
        Math.exp(-0.0115 * (activeWave.thermal.express_post_cook_mins + 3))
    ).toFixed(1)
  );

  const fillPct = Math.min(
    100,
    Math.round((activeWave.orders_joined / activeWave.target_free_threshold) * 100)
  );

  function getItemQty(itemId: string) {
    return cartItems.find((i) => i.item_id === itemId)?.quantity ?? 0;
  }

  function getAddonQty(addonId: string) {
    return instamartCart.find((i) => i.item_id === addonId)?.quantity ?? 0;
  }

  function handleCopyWhatsAppInvite() {
    if (!activeWave) return;
    const needed = activeWave.orders_to_free_delivery;
    const hotC = activeWave.thermal.express_arrival_c.toFixed(1);
    const msg =
      needed > 0
        ? `🍕 ${hall.code} Hall Swiggy Campus Express (${activeWave.name}) is at ${activeWave.orders_joined}/${activeWave.target_free_threshold}! ${needed} more order${needed > 1 ? "s" : ""} before ${activeWave.cutoff_time} unlocks ₹0 FREE delivery on ${activeWave.cluster_name} — delivered ${hotC}°C HOT to ${hall.campus_point_name}!`
        : `🎉 ${hall.code} Hall Swiggy Campus Express (${activeWave.name}) just unlocked ₹0 FREE delivery! Join before ${activeWave.cutoff_time} for ${hotC}°C HOT ${activeWave.cluster_name} drop at ${hall.campus_point_name}!`;
    navigator.clipboard.writeText(msg);
    setCopiedInvite(true);
    setTimeout(() => setCopiedInvite(false), 2400);
  }

  return (
    <div className="space-y-6 animate-fade-up">
      {/* Hero Banner: Problem vs Solution */}
      <section className="relative overflow-hidden rounded-3xl bg-swiggy-ink text-white shadow-xl">
        <div
          className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full opacity-35 blur-3xl"
          style={{ background: "radial-gradient(circle, #FC8019 0%, transparent 70%)" }}
        />
        <div
          className="pointer-events-none absolute -bottom-24 left-1/3 h-64 w-64 rounded-full opacity-20 blur-3xl"
          style={{ background: "radial-gradient(circle, #1BA672 0%, transparent 70%)" }}
        />

        <div className="relative grid grid-cols-1 gap-6 p-6 sm:p-7 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-8 space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-swiggy-orange px-3 py-1 font-display text-[11px] font-extrabold uppercase tracking-wider text-white">
                <Flame className="h-3.5 w-3.5" />
                Swiggy Campus Express • Fixed-Time Hot Waves
              </span>
              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/40 bg-emerald-500/15 px-2.5 py-0.5 font-mono text-[10px] font-bold text-emerald-200">
                Extends Swiggy Eco Saver + Shared Campus Points
              </span>
              <ProvenanceBadge source="campus_mode_sim" compact className="bg-amber-500/20 text-amber-200 border-amber-400/40" />
            </div>

            <h1 className="font-display text-2xl font-extrabold tracking-tight sm:text-3xl lg:text-[34px] lg:leading-[1.15]">
              Far-side town favorites, delivered{" "}
              <span className="text-swiggy-orange">
                {activeWave.thermal.express_arrival_c.toFixed(1)}°C HOT
              </span>{" "}
              on schedule.
            </h1>

            <p className="max-w-2xl text-sm text-slate-300 leading-relaxed">
              Medinipur Pizza Hut, OT Road KFC &amp; Royal Biryani sit 10.5–14.5 km from IIT Kharagpur — solo orders cost ₹49 and arrive cold at{" "}
              {activeWave.thermal.solo_arrival_c.toFixed(1)}°C.{" "}
              <strong className="text-white">Campus Express</strong> syncs kitchen cook times with{" "}
              <strong className="text-white">1 vented EPP hot-box rider</strong> to{" "}
              <span className="text-swiggy-orange font-semibold">{hall.campus_point_name}</span>.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-2.5 lg:col-span-4">
            <div className="rounded-2xl border border-white/10 bg-white/5 p-3 backdrop-blur-sm">
              <div className="font-mono text-xl font-extrabold text-swiggy-green">
                {activeWave.thermal.express_arrival_c.toFixed(1)}°C
              </div>
              <div className="mt-0.5 text-[11px] font-semibold text-white">Hot-Box Arrival</div>
              <div className="text-[10px] text-slate-400">
                vs {activeWave.thermal.solo_arrival_c.toFixed(1)}°C Solo
              </div>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/5 p-3 backdrop-blur-sm">
              <div className="font-mono text-xl font-extrabold text-swiggy-orange">
                {activeWave.current_fee_inr === 0 ? "₹0" : formatINR(activeWave.current_fee_inr)}
              </div>
              <div className="mt-0.5 text-[11px] font-semibold text-white">Wave Fee</div>
              <div className="text-[10px] text-slate-400">Drops to ₹0 at 15</div>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/5 p-3 backdrop-blur-sm">
              <div className="font-mono text-xl font-extrabold text-white">
                {activeWave.thermal.express_post_cook_mins}m
              </div>
              <div className="mt-0.5 text-[11px] font-semibold text-white">Post-Cook Run</div>
              <div className="text-[10px] text-slate-400">1 Stop OTP Drop</div>
            </div>
          </div>
        </div>
      </section>

      {/* Inline Fee-Drop Celebration Banner (triggered live on wave join!) */}
      {feeDropBanner && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-swiggy-orange bg-gradient-to-r from-swiggy-orange-light via-amber-50 to-swiggy-green-light p-4 shadow-md animate-fade-up">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-swiggy-orange text-white shadow-sm">
              <PartyPopper className="h-5 w-5" />
            </div>
            <div>
              <div className="font-display text-sm font-extrabold text-swiggy-ink">
                Wave Fee Drop Triggered on {feeDropBanner.waveName}! ({feeDropBanner.ordersJoined}/15 joined)
              </div>
              <p className="text-xs text-swiggy-ink-muted">
                Delivery fee just dropped from{" "}
                <span className="font-mono line-through">₹{feeDropBanner.previousFee}</span> to{" "}
                <span className="font-mono font-extrabold text-swiggy-green">
                  {feeDropBanner.newFee === 0 ? "₹0 FREE" : `₹${feeDropBanner.newFee}`}
                </span>{" "}
                for every student in {hall.code} Hall • Synced with Swiggy Campus Streaks!
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onDismissFeeDrop}
            className="rounded-xl border border-swiggy-border bg-white px-3 py-1.5 text-xs font-bold text-swiggy-ink hover:bg-swiggy-cream"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Fixed-Time Wave Selector */}
      <section>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-base font-extrabold text-swiggy-ink">
              Choose Today&apos;s Scheduled Express Wave
            </h2>
            <p className="text-xs text-swiggy-ink-muted">
              Open stranger-pooled hall waves — no friend coordination needed. Join before cut-off!
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-swiggy-border bg-white px-3 py-1 text-xs font-semibold text-swiggy-ink">
            <MapPin className="h-3.5 w-3.5 text-swiggy-orange" />
            Drop Hub: <strong>{hall.campus_point_name}</strong>
          </span>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          {waves.map((wave) => {
            const isSelected = wave.id === activeWave.id;
            const secs = countdowns[wave.id] ?? wave.cutoff_countdown_secs;
            return (
              <button
                key={wave.id}
                type="button"
                onClick={() => onSelectWave(wave.id)}
                className={cn(
                  "group relative flex flex-col justify-between rounded-2xl border p-4 text-left transition-all",
                  isSelected
                    ? "border-swiggy-orange bg-white shadow-card-hover ring-2 ring-swiggy-orange/20"
                    : "border-swiggy-border bg-white/80 hover:border-swiggy-orange/40 hover:bg-white"
                )}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={cn(
                        "rounded-lg px-2 py-0.5 font-display text-xs font-extrabold",
                        isSelected
                          ? "bg-swiggy-orange text-white"
                          : "bg-swiggy-cream text-swiggy-ink"
                      )}
                    >
                      {wave.name}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-swiggy-ink px-2 py-0.5 font-mono text-[11px] font-bold text-white">
                      <Clock className="h-3 w-3 text-swiggy-orange" />
                      {formatCountdown(secs)}
                    </span>
                  </div>

                  <div className="mt-2.5 text-xs font-bold text-swiggy-ink">
                    {wave.cluster_name}
                  </div>
                  <div className="mt-0.5 text-[11px] text-swiggy-ink-muted">
                    {wave.distance_km} km • Cut-off {wave.cutoff_time} • Hub ETA{" "}
                    <strong className="text-swiggy-ink">{wave.eta_campus_point}</strong>
                  </div>
                </div>

                <div className="mt-3 flex items-center justify-between border-t border-swiggy-border/70 pt-2.5">
                  <div className="flex items-center gap-1.5 text-xs">
                    <Users className="h-3.5 w-3.5 text-swiggy-orange" />
                    <span className="font-mono font-bold text-swiggy-ink">
                      {wave.orders_joined}/{wave.target_free_threshold}
                    </span>
                    <span className="text-[11px] text-swiggy-ink-muted">joined</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {wave.current_fee_inr < wave.solo_fee_inr && (
                      <span className="font-mono text-[11px] text-swiggy-ink-muted line-through">
                        {formatINR(wave.solo_fee_inr)}
                      </span>
                    )}
                    <span className="rounded-md bg-swiggy-green-light px-2 py-0.5 font-mono text-xs font-extrabold text-swiggy-green">
                      {wave.current_fee_inr === 0
                        ? "₹0 FREE"
                        : wave.orders_joined < 5
                          ? `${formatINR(wave.current_fee_inr)} cap`
                          : `${formatINR(wave.current_fee_inr)} fee`}
                    </span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Wave-Fill Fee Drop Bar (Pinduoduo / Meituan Pinhaofan + Campus Streaks) */}
      <section className="rounded-3xl border border-swiggy-border bg-white p-5 shadow-card">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-display text-sm font-extrabold text-swiggy-ink">
                Live Wave-Fill Fee Drop • {activeWave.name}
              </span>
              {activeWave.campus_streak_aligned && (
                <span className="inline-flex items-center gap-1 rounded-full border border-swiggy-orange/30 bg-swiggy-orange-light px-2.5 py-0.5 text-[11px] font-bold text-swiggy-orange-dark">
                  <Sparkles className="h-3 w-3 text-swiggy-orange" />
                  Campus Streaks Synced
                </span>
              )}
            </div>
            <p className="text-xs text-swiggy-ink-muted">
              <strong className="font-mono text-swiggy-ink">
                {activeWave.orders_joined} / {activeWave.target_free_threshold}
              </strong>{" "}
              students joined →{" "}
              <strong className="font-mono text-swiggy-green">
                {activeWave.current_fee_inr === 0
                  ? "₹0 FREE delivery UNLOCKED!"
                  : `${formatINR(activeWave.current_fee_inr)} fee`}
              </strong>
              {activeWave.orders_to_next_tier > 0 && activeWave.next_tier_fee_inr !== null && (
                <>
                  {" "}
                  •{" "}
                  <span className="font-semibold text-swiggy-orange-dark">
                    {activeWave.orders_to_next_tier} more drops fee to{" "}
                    {activeWave.next_tier_fee_inr === 0
                      ? "₹0 FREE"
                      : formatINR(activeWave.next_tier_fee_inr)}
                    !
                  </span>
                </>
              )}
              {activeWave.orders_to_free_delivery > activeWave.orders_to_next_tier && (
                <> ({activeWave.orders_to_free_delivery} more unlocks ₹0 FREE delivery)</>
              )}
            </p>
          </div>

          <button
            type="button"
            onClick={handleCopyWhatsAppInvite}
            className={cn(
              "inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-bold transition-all",
              copiedInvite
                ? "border-emerald-300 bg-swiggy-green-light text-swiggy-green"
                : "border-swiggy-orange/30 bg-swiggy-orange-light/70 text-swiggy-orange-dark hover:bg-swiggy-orange hover:text-white"
            )}
          >
            {copiedInvite ? (
              <>
                <Check className="h-3.5 w-3.5" />
                Copied {hall.code} Hall Invite!
              </>
            ) : (
              <>
                <Share2 className="h-3.5 w-3.5" />
                Copy {hall.code} Hall WhatsApp Invite
              </>
            )}
          </button>
        </div>

        {/* Animated Progress Track */}
        <div className="mt-4">
          <div className="relative h-4 w-full overflow-hidden rounded-full bg-swiggy-cream border border-swiggy-border">
            <div
              className="h-full rounded-full transition-all duration-700 ease-out"
              style={{
                width: `${Math.max(8, fillPct)}%`,
                background:
                  activeWave.current_fee_inr === 0
                    ? "linear-gradient(90deg, #1BA672 0%, #10B981 100%)"
                    : "linear-gradient(90deg, #FC8019 0%, #F59E0B 60%, #1BA672 100%)",
              }}
            />
          </div>

          {/* Tier Milestones */}
          <div className="mt-2.5 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {feeTiers.map((tier) => {
              const reached = activeWave.orders_joined >= tier.min_orders;
              return (
                <div
                  key={tier.min_orders}
                  className={cn(
                    "rounded-xl border px-2.5 py-1.5 text-center transition-colors",
                    reached
                      ? "border-emerald-200 bg-swiggy-green-light/60"
                      : "border-swiggy-border bg-swiggy-cream/50"
                  )}
                >
                  <div
                    className={cn(
                      "font-mono text-xs font-extrabold",
                      reached ? "text-swiggy-green" : "text-swiggy-ink-muted"
                    )}
                  >
                    {tier.fee_inr === 0 ? "₹0 FREE" : formatINR(tier.fee_inr)}
                  </div>
                  <div className="text-[10px] font-semibold text-swiggy-ink-muted">
                    {tier.label}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Break-Even Pill (5–9 orders) OR Cold-Start T-15m Corridor Merge Simulator (strictly n < 5 or already merged) */}
          {!activeWave.corridor_merged && activeWave.orders_joined >= 5 && activeWave.orders_joined < 10 && (
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-emerald-200 bg-swiggy-green-light/60 px-3.5 py-2 text-[11px] font-semibold text-emerald-900">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-swiggy-green" />
                <span>
                  ✓ Above Break-Even (<strong className="font-mono">{activeWave.orders_joined} ≥ n*=4</strong>) •{" "}
                  <strong className="text-swiggy-orange-dark">
                    {activeWave.orders_to_next_tier} order{activeWave.orders_to_next_tier === 1 ? "" : "s"} drops fee{" "}
                    {formatINR(activeWave.current_fee_inr)}→{formatINR(activeWave.next_tier_fee_inr ?? 15)}
                  </strong>
                </span>
              </span>
              <span className="font-mono text-[10px] font-bold text-swiggy-green">
                Retroactive Final-Wave Pricing • 0% Cancellations
              </span>
            </div>
          )}

          {(activeWave.orders_joined < 5 || activeWave.corridor_merged) && (
            <div
              className={cn(
                "mt-3.5 flex flex-col gap-3 rounded-2xl border p-3.5 text-xs transition-all sm:flex-row sm:items-center sm:justify-between",
                activeWave.corridor_merged
                  ? "border-emerald-300 bg-swiggy-green-light/70"
                  : "border-amber-200 bg-amber-50/75"
              )}
            >
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span
                    className={cn(
                      "inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-mono text-[10px] font-extrabold uppercase",
                      activeWave.corridor_merged
                        ? "bg-swiggy-green text-white"
                        : "bg-swiggy-ink text-white"
                    )}
                  >
                    <GitMerge className="h-3 w-3 shrink-0" />
                    {activeWave.corridor_merged
                      ? `Corridor Merged: ${hall.code} + ${partnerHallCode} (2-Stop Drop)`
                      : "T-15m Cold-Start Guard • 0% Cancellation SLA"}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full border border-emerald-300 bg-white px-2 py-0.5 font-mono text-[10px] font-bold text-swiggy-green">
                    <ShieldCheck className="h-3 w-3 shrink-0" />
                    Retroactive ₹25 Cap • Budget-Neutral Streaks
                  </span>
                </div>
                <p className="text-[11px] text-swiggy-ink-muted leading-snug">
                  {activeWave.corridor_merged ? (
                    <>
                      Adjacent halls pooled (<strong className="text-swiggy-ink">{activeWave.orders_joined}/15</strong>) — fee dropped retroactively to{" "}
                      <strong className="font-mono text-swiggy-green">{formatINR(activeWave.current_fee_inr)}</strong>! Rider makes{" "}
                      <strong className="text-swiggy-ink">2 sequential per-hall drops</strong> (zero post-curfew walking); worst-case Stop #1 stays{" "}
                      <strong className="font-mono text-swiggy-green">{worstCaseStop1C.toFixed(1)}°C (&gt;60°C)</strong>.
                    </>
                  ) : (
                    <>
                      Below 5 orders at T-15m? Auto-merges adjacent corridor (<strong className="text-swiggy-ink">{hall.code} + {partnerHallCode}</strong>, 2-stop per-hall drop, zero curfew walk) or co-loads with Eco Saver under the ₹25 cap — <strong className="text-swiggy-ink">never cancels</strong>.
                    </>
                  )}
                </p>
              </div>

              {!activeWave.corridor_merged && onTriggerCorridorMerge && (
                <button
                  type="button"
                  disabled={mergingWaveId === activeWave.id}
                  onClick={() => onTriggerCorridorMerge(activeWave.id)}
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-swiggy-ink px-3.5 py-2 text-center text-xs font-extrabold text-white whitespace-normal leading-snug transition hover:bg-swiggy-orange disabled:opacity-50 sm:w-auto sm:shrink-0"
                >
                  {mergingWaveId === activeWave.id ? (
                    <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin" />
                  ) : (
                    <GitMerge className="h-3.5 w-3.5 shrink-0 text-swiggy-orange" />
                  )}
                  <span>
                    Simulate T-15m Corridor Merge ({hall.code} + {partnerHallCode} → 11/15 • ₹15)
                  </span>
                </button>
              )}
            </div>
          )}
        </div>
      </section>

      {/* Cook-to-Depart & Thermal Arrival Curve */}
      <ThermalCurveCard wave={activeWave} />

      {/* Far-Side Town Restaurants & Dish Cards */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-lg font-extrabold text-swiggy-ink">
              Restaurants on {activeWave.name} ({activeWave.cluster_name})
            </h2>
            <p className="text-xs text-swiggy-ink-muted">
              1-click add to wave cart • Staggered KDS syncs ≤350m cluster kitchens (6m load cap, +4m straggler cutoff)
            </p>
          </div>
          {cartItems.length > 0 && cartItems[0].channel === "express_wave" && (
            <button
              type="button"
              onClick={onOpenCart}
              className="rounded-xl bg-swiggy-orange px-4 py-2 text-xs font-extrabold text-white shadow-orange-glow hover:bg-swiggy-orange-dark"
            >
              Review Wave Cart &amp; Confirm →
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
          {activeWave.restaurants.map((rest) => (
            <div
              key={rest.id}
              className="flex flex-col overflow-hidden rounded-3xl border border-swiggy-border bg-white shadow-card transition-all hover:shadow-card-hover"
            >
              {/* Restaurant Header */}
              <div className="border-b border-swiggy-border bg-gradient-to-br from-swiggy-cream to-white p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-display text-base font-extrabold text-swiggy-ink">
                      {rest.name}
                    </h3>
                    <p className="text-xs text-swiggy-ink-muted">{rest.cuisine}</p>
                  </div>
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-swiggy-green px-2 py-0.5 font-mono text-xs font-bold text-white">
                    <Star className="h-3 w-3 fill-white" />
                    {rest.rating.toFixed(1)}
                  </span>
                </div>

                {/* Express vs Solo Pill */}
                <div className="mt-3 flex flex-wrap items-center gap-1.5 text-[11px]">
                  <span className="inline-flex items-center gap-1 rounded-full bg-swiggy-green-light px-2.5 py-0.5 font-mono font-bold text-swiggy-green">
                    <Thermometer className="h-3 w-3" />
                    Wave: {rest.express_arrival_c.toFixed(1)}°C ({rest.express_post_cook_mins}m)
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-swiggy-cold-light px-2 py-0.5 font-mono font-semibold text-blue-700">
                    Solo: {rest.solo_arrival_c.toFixed(1)}°C ({rest.solo_eta_mins}m)
                  </span>
                </div>

                {rest.tags.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1">
                    {rest.tags.map((tag) => (
                      <span
                        key={tag}
                        className="rounded-md bg-white px-2 py-0.5 text-[10px] font-semibold text-swiggy-ink-muted border border-swiggy-border"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Menu Items */}
              <div className="flex-1 divide-y divide-swiggy-border/70 p-4">
                {rest.menu.map((item) => {
                  const qty = getItemQty(item.id);
                  return (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <VegBadge isVeg={item.is_veg} />
                          <span className="rounded bg-swiggy-orange-light px-1.5 py-0.5 text-[10px] font-bold text-swiggy-orange-dark">
                            {item.tag}
                          </span>
                        </div>
                        <div className="mt-1 text-xs font-bold text-swiggy-ink leading-snug">
                          {item.name}
                        </div>
                        <div className="mt-1 flex items-center gap-2 font-mono text-[11px]">
                          <span className="font-extrabold text-swiggy-ink">
                            {formatINR(item.price_inr)}
                          </span>
                          <span className="text-swiggy-ink-muted">•</span>
                          <span className="text-swiggy-ink-muted">{item.protein_g}g protein</span>
                        </div>
                      </div>

                      {qty > 0 ? (
                        <div className="flex shrink-0 items-center gap-1 rounded-xl border border-swiggy-orange bg-swiggy-orange-light px-1.5 py-1">
                          <button
                            type="button"
                            onClick={() => onUpdateCartQty(item.id, -1)}
                            className="rounded-lg p-1 text-swiggy-orange-dark hover:bg-white"
                            aria-label={`Decrease quantity of ${item.name}`}
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <span className="w-5 text-center font-mono text-xs font-extrabold text-swiggy-orange-dark">
                            {qty}
                          </span>
                          <button
                            type="button"
                            onClick={() => onUpdateCartQty(item.id, 1)}
                            className="rounded-lg p-1 text-swiggy-orange-dark hover:bg-white"
                            aria-label={`Increase quantity of ${item.name}`}
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onAddWaveItem(activeWave, rest, item)}
                          className="shrink-0 rounded-xl border border-swiggy-orange/40 bg-white px-3 py-1.5 font-display text-xs font-extrabold text-swiggy-orange transition hover:bg-swiggy-orange hover:text-white"
                        >
                          + Add Wave
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* DoubleDash × Swiggy Instamart Zero-Fee Strip */}
      <section className="rounded-3xl border border-swiggy-orange/30 bg-gradient-to-r from-swiggy-orange-light/80 via-white to-swiggy-green-light/50 p-5 shadow-card">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-swiggy-orange px-2.5 py-0.5 font-display text-[11px] font-extrabold uppercase tracking-wide text-white">
                <Zap className="h-3 w-3" />
                DoubleDash × Swiggy Instamart
              </span>
              <span className="rounded-full bg-swiggy-green-light px-2.5 py-0.5 font-mono text-[11px] font-extrabold text-swiggy-green">
                ₹0 EXTRA DELIVERY FEE
              </span>
              <ProvenanceBadge
                source={instamartAddons[0]?.source ?? "campus_mode_sim"}
                compact
              />
            </div>
            <h3 className="mt-1.5 font-display text-base font-extrabold text-swiggy-ink">
              Add Chilled Drinks &amp; Snacks to the Same {activeWave.name} Hot-Box Rider
            </h3>
            <p className="text-xs text-swiggy-ink-muted">
              Dual-compartment insulated sleeve keeps drinks chilled while your pizza/biryani stays {activeWave.thermal.express_arrival_c.toFixed(1)}°C hot.
            </p>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
          {instamartAddons.map((addon) => {
            const qty = getAddonQty(addon.id);
            return (
              <div
                key={addon.id}
                className="flex flex-col justify-between rounded-2xl border border-swiggy-border bg-white p-3.5 transition hover:border-swiggy-orange/50"
              >
                <div>
                  <div className="flex items-center justify-between gap-1">
                    <span className="rounded-md bg-swiggy-cream px-1.5 py-0.5 text-[10px] font-bold text-swiggy-ink-muted">
                      {addon.category}
                    </span>
                    <span className="font-mono text-[10px] font-bold text-swiggy-green">
                      {addon.badge}
                    </span>
                  </div>
                  <div className="mt-2 text-xs font-bold text-swiggy-ink leading-snug">
                    {addon.name}
                  </div>
                  <div className="mt-0.5 font-mono text-[11px] text-swiggy-ink-muted">
                    {addon.weight_label}
                  </div>
                </div>

                <div className="mt-3 flex items-center justify-between pt-2 border-t border-swiggy-border/60">
                  <span className="font-mono text-sm font-extrabold text-swiggy-ink">
                    {formatINR(addon.price_inr)}
                  </span>
                  {qty > 0 ? (
                    <div className="flex items-center gap-1 rounded-lg border border-swiggy-orange bg-swiggy-orange-light px-1 py-0.5">
                      <button
                        type="button"
                        onClick={() => onUpdateAddonQty(addon.id, -1)}
                        className="p-0.5 text-swiggy-orange-dark"
                      >
                        <Minus className="h-3 w-3" />
                      </button>
                      <span className="w-4 text-center font-mono text-xs font-bold text-swiggy-orange-dark">
                        {qty}
                      </span>
                      <button
                        type="button"
                        onClick={() => onUpdateAddonQty(addon.id, 1)}
                        className="p-0.5 text-swiggy-orange-dark"
                      >
                        <Plus className="h-3 w-3" />
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onAddInstamartAddon(addon)}
                      className="rounded-lg bg-swiggy-ink px-2.5 py-1 text-[11px] font-bold text-white transition hover:bg-swiggy-orange"
                    >
                      + Add ₹0 Fee
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}

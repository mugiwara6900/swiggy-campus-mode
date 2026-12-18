"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  BarChart3,
  Calculator,
  CheckCircle2,
  Flame,
  IndianRupee,
  Layers,
  MapPin,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Target,
  Thermometer,
  TrendingUp,
  Truck,
} from "lucide-react";
import type { OpsSummaryResponse } from "@/lib/types";
import type { PostPickupRating } from "./CampusPointConsoleTab";
import { cn, formatINR } from "@/lib/utils";
import { ProvenanceBadge } from "./ProvenanceBadge";

interface SwiggyOpsTabProps {
  opsData: OpsSummaryResponse | null;
  sessionRatings: PostPickupRating[];
}

export function SwiggyOpsTab({ opsData, sessionRatings }: SwiggyOpsTabProps) {
  // Slide 4 Interactive Break-Even Widget: smallest integer n where R/n + H < S
  const [runCostR, setRunCostR] = useState<number>(
    opsData?.breakeven_model?.default_inputs.run_cost_R_inr ?? 180
  );
  const [handoffFeeH, setHandoffFeeH] = useState<number>(
    opsData?.breakeven_model?.default_inputs.handoff_fee_H_inr ?? 5
  );
  const [soloCostS, setSoloCostS] = useState<number>(
    opsData?.breakeven_model?.default_inputs.solo_trip_cost_S_inr ?? 60
  );
  const [sampleBatchN, setSampleBatchN] = useState<number>(10);
  const syncedDefaultsRef = useRef(false);

  useEffect(() => {
    const defaults = opsData?.breakeven_model?.default_inputs;
    if (defaults && !syncedDefaultsRef.current) {
      syncedDefaultsRef.current = true;
      setRunCostR(defaults.run_cost_R_inr);
      setHandoffFeeH(defaults.handoff_fee_H_inr);
      setSoloCostS(defaults.solo_trip_cost_S_inr);
    }
  }, [opsData?.breakeven_model?.default_inputs]);

  if (!opsData) {
    return (
      <div className="rounded-3xl border border-swiggy-border bg-white p-10 text-center text-sm text-swiggy-ink-muted">
        Loading Swiggy Ops &amp; Unit Economics Dashboard…
      </div>
    );
  }

  const { live_prototype_metrics: live, modeled_pilot_kpis: pilot, wave_breakdown, unit_economics_comparison } =
    opsData;

  const feasible = soloCostS > handoffFeeH;
  const breakEvenN = feasible ? Math.floor(runCostR / (soloCostS - handoffFeeH)) + 1 : null;
  const expressCostAtN = runCostR / Math.max(1, sampleBatchN) + handoffFeeH;
  const savingsAtN = soloCostS - expressCostAtN;

  const hotRatingsCount = sessionRatings.filter((r) => r.temp === "Hot").length;
  const backendRatingsTotal = live.total_ratings_count ?? 0;
  const liveHotPct =
    backendRatingsTotal > 0 &&
    live.live_hot_rating_pct !== undefined &&
    live.live_hot_rating_pct !== null
      ? Math.round(live.live_hot_rating_pct)
      : sessionRatings.length > 0
        ? Math.round((hotRatingsCount / sessionRatings.length) * 100)
        : null;
  const effectiveRatingsCount = Math.max(backendRatingsTotal, sessionRatings.length);
  const pilotSpec = opsData.pilot_spec ?? {
    halls_count: 4,
    daily_slots: 2,
    campuses_screened: 50,
    framing: "Extending Swiggy Eco Saver with fixed departures + shared hall Campus Points",
  };

  return (
    <div className="space-y-6 animate-fade-up">
      {/* Executive Header */}
      <section className="rounded-3xl bg-swiggy-ink p-6 text-white shadow-xl">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-swiggy-orange px-3 py-1 font-display text-[11px] font-extrabold uppercase tracking-wider text-white">
                <BarChart3 className="h-3.5 w-3.5" />
                Swiggy Ops &amp; Unit Economics
              </span>
              <span className="rounded-full border border-amber-400/50 bg-amber-500/20 px-2.5 py-0.5 font-mono text-[10px] font-bold text-amber-200">
                MODELED SIMULATION
              </span>
              <ProvenanceBadge
                source="campus_mode_sim"
                compact
                className="bg-white/10 text-slate-200 border-white/20"
              />
            </div>
            <h1 className="font-display text-2xl font-extrabold sm:text-3xl">
              Extending Swiggy Eco Saver into High-Density Campus Waves
            </h1>
            <p className="text-sm text-slate-300 leading-relaxed">
              Fixed-time departures + shared Hall Campus Points replace 1-rider-per-order highway runs with single-stop insulated hot-box drops — turning cold, loss-making residential campus orders into hot, margin-positive daily habit.
            </p>
          </div>

          {/* Slide 5 Pilot Footprint Pill Card */}
          <div className="rounded-2xl border border-white/15 bg-white/5 p-4 backdrop-blur-sm min-w-[270px]">
            <div className="font-mono text-[10px] font-bold uppercase tracking-wider text-swiggy-orange">
              Slide 5 • Phase 1 Pilot Spec
            </div>
            <div className="mt-2 grid grid-cols-3 gap-2 text-center">
              <div className="rounded-xl bg-white/10 p-2">
                <div className="font-mono text-lg font-extrabold text-white">
                  {pilotSpec.halls_count}
                </div>
                <div className="text-[10px] text-slate-300">KGP Halls</div>
              </div>
              <div className="rounded-xl bg-white/10 p-2">
                <div className="font-mono text-lg font-extrabold text-swiggy-orange">
                  {pilotSpec.daily_slots}
                </div>
                <div className="text-[10px] text-slate-300">Daily Slots</div>
              </div>
              <div className="rounded-xl bg-white/10 p-2">
                <div className="font-mono text-lg font-extrabold text-swiggy-green">
                  {pilotSpec.campuses_screened}
                </div>
                <div className="text-[10px] text-slate-300">Campuses Screened</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Live Prototype Session Metrics (updates live during demo!) */}
      <section className="rounded-3xl border border-emerald-200 bg-gradient-to-r from-emerald-50/70 via-white to-swiggy-cream p-5 shadow-card">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3.5">
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-swiggy-green animate-pulse-dot" />
            <h2 className="font-display text-sm font-extrabold text-swiggy-ink">
              Live Prototype Session Telemetry (SQLite DB)
            </h2>
          </div>
          <span className="font-mono text-[11px] text-swiggy-ink-muted">
            Updates live as you join waves, verify OTPs, or log temp ratings
          </span>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          <div className="rounded-2xl border border-swiggy-border bg-white p-3.5">
            <div className="text-[11px] font-semibold text-swiggy-ink-muted">Wave Orders</div>
            <div className="mt-1 font-mono text-xl font-extrabold text-swiggy-ink">
              {live.total_wave_orders}
            </div>
          </div>
          <div className="rounded-2xl border border-swiggy-border bg-white p-3.5">
            <div className="text-[11px] font-semibold text-swiggy-ink-muted">Campus Eats</div>
            <div className="mt-1 font-mono text-xl font-extrabold text-swiggy-ink">
              {live.total_eats_orders}
            </div>
          </div>
          <div className="rounded-2xl border border-swiggy-border bg-white p-3.5">
            <div className="text-[11px] font-semibold text-swiggy-ink-muted">Avg Wave Fill</div>
            <div className="mt-1 font-mono text-xl font-extrabold text-swiggy-orange-dark">
              {live.avg_wave_fill_pct}%
            </div>
          </div>
          <div className="rounded-2xl border border-swiggy-border bg-white p-3.5">
            <div className="text-[11px] font-semibold text-swiggy-ink-muted">OTP Handoffs</div>
            <div className="mt-1 font-mono text-xl font-extrabold text-swiggy-green">
              {live.verified_handoffs}
            </div>
          </div>
          <div className="rounded-2xl border border-swiggy-border bg-white p-3.5">
            <div className="text-[11px] font-semibold text-swiggy-ink-muted">Canteen Earned</div>
            <div className="mt-1 font-mono text-xl font-extrabold text-swiggy-green">
              {formatINR(live.live_canteen_earnings_inr)}
            </div>
          </div>
          <div className="rounded-2xl border border-swiggy-border bg-white p-3.5">
            <div className="text-[11px] font-semibold text-swiggy-ink-muted">Student Hot SLA</div>
            <div className="mt-1 font-mono text-xl font-extrabold text-swiggy-ink">
              {liveHotPct !== null ? `${liveHotPct}%` : "—"}
            </div>
            <div className="text-[10px] text-swiggy-ink-muted">
              {effectiveRatingsCount > 0
                ? `${effectiveRatingsCount} live rating(s)`
                : "0 rated yet • Rate in Tab 4"}
            </div>
          </div>
        </div>
      </section>

      {/* Modeled Pilot KPI Cards */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-3xl border border-swiggy-border bg-white p-5 shadow-card">
          <div className="flex items-center justify-between">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-swiggy-orange-light text-swiggy-orange">
              <Layers className="h-4 w-4" />
            </span>
            <span className="rounded-full bg-amber-50 px-2 py-0.5 font-mono text-[10px] font-bold text-amber-800 border border-amber-200">
              MODELED
            </span>
          </div>
          <div className="mt-3 font-mono text-3xl font-extrabold text-swiggy-ink">
            {pilot.avg_wave_fill_pct}%
          </div>
          <div className="mt-1 font-display text-xs font-bold text-swiggy-ink">
            Projected Wave Fill Rate
          </div>
          <p className="mt-1 text-[11px] text-swiggy-ink-muted">
            {pilot.campus_name} ({pilot.addressable_students.toLocaleString("en-IN")} students)
          </p>
        </div>

        <div className="rounded-3xl border border-swiggy-border bg-white p-5 shadow-card">
          <div className="flex items-center justify-between">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-swiggy-green-light text-swiggy-green">
              <Truck className="h-4 w-4" />
            </span>
            <span className="rounded-full bg-amber-50 px-2 py-0.5 font-mono text-[10px] font-bold text-amber-800 border border-amber-200">
              MODELED
            </span>
          </div>
          <div className="mt-3 font-mono text-3xl font-extrabold text-swiggy-green">
            {pilot.rider_trips_saved_pct}%
          </div>
          <div className="mt-1 font-display text-xs font-bold text-swiggy-ink">
            Rider Trips Saved ({pilot.rider_trips_saved_daily}/day)
          </div>
          <p className="mt-1 text-[11px] text-swiggy-ink-muted">
            1 hot-box rider replaces 10–15 individual Medinipur runs
          </p>
        </div>

        <div className="rounded-3xl border border-swiggy-border bg-white p-5 shadow-card">
          <div className="flex items-center justify-between gap-1.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-swiggy-orange-light text-swiggy-orange">
              <Thermometer className="h-4 w-4" />
            </span>
            <div className="flex items-center gap-1">
              <span className="rounded-full bg-swiggy-green-light px-2 py-0.5 font-mono text-[10px] font-bold text-swiggy-green">
                +{(pilot.avg_express_arrival_c - pilot.avg_solo_arrival_c).toFixed(1)}°C
              </span>
              <span className="rounded-full bg-amber-50 px-2 py-0.5 font-mono text-[10px] font-bold text-amber-800 border border-amber-200">
                MODELED
              </span>
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="font-mono text-3xl font-extrabold text-swiggy-ink">
              {pilot.on_time_hot_pct}%
            </span>
            <span className="font-mono text-xs font-bold text-blue-600">
              vs {pilot.solo_baseline_hot_pct}% solo
            </span>
          </div>
          <div className="mt-1 font-display text-xs font-bold text-swiggy-ink">
            On-Time Hot Arrival (≥60°C)
          </div>
          <p className="mt-1 text-[11px] text-swiggy-ink-muted">
            8 PM Wave {pilot.avg_express_arrival_c.toFixed(1)}°C Express vs {pilot.avg_solo_arrival_c.toFixed(1)}°C solo
          </p>
        </div>

        <div className="rounded-3xl border border-swiggy-border bg-white p-5 shadow-card">
          <div className="flex items-center justify-between">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
              <IndianRupee className="h-4 w-4" />
            </span>
            <span className="rounded-full bg-amber-50 px-2 py-0.5 font-mono text-[10px] font-bold text-amber-800 border border-amber-200">
              MODELED
            </span>
          </div>
          <div className="mt-3 font-mono text-2xl font-extrabold text-swiggy-green">
            {pilotSpec.phase1_monthly_canteen_range_inr ?? "₹10.4k–₹13k/mo"}
          </div>
          <div className="mt-1 font-display text-xs font-bold text-swiggy-ink">
            Phase 1 Canteen Earnings (4 Halls · 2 Slots)
          </div>
          <p className="mt-1 text-[11px] text-swiggy-ink-muted">
            ₹5/drop • Full KGP (10 halls · 3 slots):{" "}
            <strong className="font-mono text-swiggy-ink">
              {pilotSpec.full_kgp_monthly_canteen_range_inr ?? "₹36.4k–₹42k/mo"}
            </strong>
          </p>
        </div>
      </section>

      {/* Slide 4 Interactive Break-Even Widget: R/n + H < S */}
      <section className="rounded-3xl border border-swiggy-border bg-white p-6 shadow-card">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-swiggy-border pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-swiggy-ink text-swiggy-orange">
              <Calculator className="h-5 w-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-display text-base font-extrabold text-swiggy-ink">
                  Slide 4 Interactive Break-Even Simulator
                </h2>
                <span className="rounded-md bg-swiggy-cream px-2 py-0.5 font-mono text-xs font-extrabold text-swiggy-orange-dark border border-swiggy-orange/30">
                  R / n + H &lt; S
                </span>
              </div>
              <p className="text-xs text-swiggy-ink-muted mt-0.5">
                Illustrative route inputs — replace with Swiggy disclosures / local quotes
              </p>
            </div>
          </div>

          <div className="rounded-2xl bg-swiggy-green-light px-4 py-2 text-right border border-emerald-200">
            <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-800">
              Minimum Break-Even Wave Size (n*)
            </div>
            <div className="font-mono text-2xl font-extrabold text-swiggy-green">
              {breakEvenN !== null ? `${breakEvenN} orders / wave` : "Unfeasible (H ≥ S)"}
            </div>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Sliders */}
          <div className="space-y-4 lg:col-span-7">
            <div>
              <div className="flex justify-between text-xs font-bold text-swiggy-ink">
                <span className="flex items-center gap-1.5">
                  <SlidersHorizontal className="h-3.5 w-3.5 text-swiggy-orange" />
                  Fixed Express Run Cost (R)
                </span>
                <span className="font-mono text-swiggy-orange-dark">₹{runCostR} / run</span>
              </div>
              <input
                type="range"
                min={80}
                max={400}
                step={10}
                value={runCostR}
                onChange={(e) => setRunCostR(Number(e.target.value))}
                className="mt-1.5 w-full accent-[#FC8019]"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs font-bold text-swiggy-ink">
                <span>Campus Point Canteen Handoff Fee (H)</span>
                <span className="font-mono text-swiggy-orange-dark">₹{handoffFeeH} / order</span>
              </div>
              <input
                type="range"
                min={0}
                max={20}
                step={1}
                value={handoffFeeH}
                onChange={(e) => setHandoffFeeH(Number(e.target.value))}
                className="mt-1.5 w-full accent-[#FC8019]"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs font-bold text-swiggy-ink">
                <span>Solo Far-Town Trip Cost Baseline (S)</span>
                <span className="font-mono text-blue-700">₹{soloCostS} / order</span>
              </div>
              <input
                type="range"
                min={25}
                max={120}
                step={5}
                value={soloCostS}
                onChange={(e) => setSoloCostS(Number(e.target.value))}
                className="mt-1.5 w-full accent-[#3B82F6]"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs font-bold text-swiggy-ink">
                <span>Simulated Wave Orders (n)</span>
                <span className="font-mono text-swiggy-green">{sampleBatchN} orders</span>
              </div>
              <input
                type="range"
                min={1}
                max={20}
                step={1}
                value={sampleBatchN}
                onChange={(e) => setSampleBatchN(Number(e.target.value))}
                className="mt-1.5 w-full accent-[#1BA672]"
              />
            </div>
          </div>

          {/* Live Formula Output Box */}
          <div className="flex flex-col justify-between rounded-2xl border border-swiggy-border bg-swiggy-cream/60 p-5 lg:col-span-5">
            <div className="space-y-3">
              <div className="font-mono text-xs font-bold text-swiggy-ink-muted">
                AT n = {sampleBatchN} ORDERS PER WAVE:
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl bg-white p-3 border border-swiggy-border">
                  <div className="text-[11px] font-semibold text-swiggy-ink-muted">
                    Express Cost (R/n + H)
                  </div>
                  <div className="mt-1 font-mono text-xl font-extrabold text-swiggy-green">
                    ₹{expressCostAtN.toFixed(1)}
                  </div>
                  <div className="font-mono text-[10px] text-swiggy-ink-muted">
                    ₹{(runCostR / sampleBatchN).toFixed(1)} + ₹{handoffFeeH}
                  </div>
                </div>
                <div className="rounded-xl bg-white p-3 border border-blue-200">
                  <div className="text-[11px] font-semibold text-swiggy-ink-muted">
                    Solo Trip Cost (S)
                  </div>
                  <div className="mt-1 font-mono text-xl font-extrabold text-blue-700">
                    ₹{soloCostS.toFixed(1)}
                  </div>
                  <div className="font-mono text-[10px] text-swiggy-ink-muted">
                    1-to-1 rider run
                  </div>
                </div>
              </div>

              <div
                className={cn(
                  "rounded-xl p-3 text-xs font-bold flex items-center justify-between",
                  savingsAtN > 0
                    ? "bg-swiggy-green-light text-swiggy-green border border-emerald-200"
                    : "bg-red-50 text-red-700 border border-red-200"
                )}
              >
                <span className="flex items-center gap-1.5">
                  {savingsAtN > 0 ? (
                    <CheckCircle2 className="h-4 w-4" />
                  ) : (
                    <AlertTriangle className="h-4 w-4" />
                  )}
                  {savingsAtN > 0 ? "Margin-Positive Wave!" : "Below Break-Even"}
                </span>
                <span className="font-mono">
                  {savingsAtN >= 0 ? `+₹${savingsAtN.toFixed(1)}` : `-₹${Math.abs(savingsAtN).toFixed(1)}`} / order
                </span>
              </div>
            </div>

            <p className="mt-3 text-[11px] text-swiggy-ink-muted leading-snug">
              Smallest integer <code className="font-mono font-bold">n</code> solving{" "}
              <code className="font-mono font-bold">
                {runCostR}/n + {handoffFeeH} &lt; {soloCostS}
              </code>{" "}
              is <strong className="text-swiggy-ink">n* = {breakEvenN ?? "N/A"}</strong>. Illustrative route inputs — replace with Swiggy disclosures / local quotes.
            </p>
          </div>
        </div>
      </section>

      {/* Active Waves Breakdown + Solo vs Express Unit Economics Table */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Wave Fill Breakdown */}
        <div className="rounded-3xl border border-swiggy-border bg-white p-5 shadow-card lg:col-span-5">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="font-display text-base font-extrabold text-swiggy-ink">
                Active Wave Fill &amp; Trips Saved
              </h2>
              <p className="text-[11px] text-swiggy-ink-muted">
                15-meal rigid EPP rack cap • Rider #2 auto-splits at 16+
              </p>
            </div>
            <Flame className="h-4 w-4 shrink-0 text-swiggy-orange" />
          </div>

          <div className="space-y-3.5">
            {wave_breakdown.map((w) => (
              <div
                key={w.wave_id}
                className="rounded-2xl border border-swiggy-border bg-swiggy-cream/50 p-3.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="font-display text-xs font-extrabold text-swiggy-ink">
                      {w.name}
                    </div>
                    <div className="flex items-center gap-1 text-[11px] text-swiggy-ink-muted">
                      <MapPin className="h-3 w-3 text-swiggy-orange" />
                      {w.cluster_name}
                    </div>
                  </div>
                  <span className="shrink-0 rounded-lg bg-swiggy-green-light px-2 py-0.5 font-mono text-xs font-extrabold text-swiggy-green">
                    {w.rider_trips_saved} trips saved
                  </span>
                </div>

                <div className="mt-2.5 h-2.5 w-full overflow-hidden rounded-full bg-white border border-swiggy-border">
                  <div
                    className="h-full rounded-full bg-swiggy-orange transition-all"
                    style={{ width: `${Math.min(100, w.fill_pct)}%` }}
                  />
                </div>

                <div className="mt-1.5 flex items-center justify-between font-mono text-[11px] text-swiggy-ink-muted">
                  <span>
                    {w.orders_joined}/{w.max_capacity} meals ({w.fill_pct}%)
                  </span>
                  <span>
                    Fee {w.current_fee_inr === 0 ? "₹0" : formatINR(w.current_fee_inr)} •{" "}
                    {w.express_arrival_c.toFixed(1)}°C
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Unit Economics Table (Responsive Stacked Cards on <sm, Clean Table on sm+) */}
        <div className="rounded-3xl border border-swiggy-border bg-white p-5 shadow-card lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="font-display text-base font-extrabold text-swiggy-ink">
                Solo Delivery vs. Campus Express Comparison
              </h2>
              <p className="text-xs text-swiggy-ink-muted">
                Illustrative unit economics — reconcile with Swiggy disclosed financials
              </p>
            </div>
            <span className="inline-flex items-center gap-1 rounded-full bg-swiggy-green-light px-2.5 py-1 text-[11px] font-bold text-swiggy-green">
              <TrendingUp className="h-3.5 w-3.5" />
              Contribution Margin Flip
            </span>
          </div>

          {/* Mobile Stacked Cards (< sm) — Zero Horizontal Clipping on 390px */}
          <div className="space-y-3 sm:hidden">
            {unit_economics_comparison.map((row) => (
              <div
                key={row.metric}
                className="rounded-2xl border border-swiggy-border bg-swiggy-cream/40 p-3.5 space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="font-display text-xs font-extrabold text-swiggy-ink leading-snug">
                    {row.metric}
                  </span>
                  <span className="shrink-0 rounded-full bg-swiggy-green-light px-2 py-0.5 font-mono text-[10px] font-extrabold text-swiggy-green">
                    {row.delta_label}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2 text-[11px]">
                  <div className="rounded-xl border border-blue-200/70 bg-white p-2">
                    <div className="text-[9px] font-bold uppercase tracking-wider text-swiggy-ink-muted">
                      Solo Baseline
                    </div>
                    <div className="mt-0.5 font-semibold text-blue-700 leading-snug">
                      {row.solo_delivery}
                    </div>
                  </div>
                  <div className="rounded-xl border border-emerald-200/80 bg-white p-2">
                    <div className="text-[9px] font-bold uppercase tracking-wider text-swiggy-ink-muted">
                      Campus Express
                    </div>
                    <div className="mt-0.5 font-bold text-swiggy-ink leading-snug">
                      {row.campus_express}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Desktop / Tablet Table (sm+) */}
          <div className="hidden sm:block overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-swiggy-border text-[10px] font-bold uppercase tracking-wider text-swiggy-ink-muted">
                  <th className="pb-2.5 pr-3">Metric</th>
                  <th className="pb-2.5 px-3">Solo Baseline</th>
                  <th className="pb-2.5 px-3">Campus Express</th>
                  <th className="pb-2.5 pl-3 text-right">Impact</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-swiggy-border/70">
                {unit_economics_comparison.map((row) => (
                  <tr key={row.metric}>
                    <td className="py-3 pr-3 font-bold text-swiggy-ink">{row.metric}</td>
                    <td className="py-3 px-3 text-blue-700 font-medium">{row.solo_delivery}</td>
                    <td className="py-3 px-3 font-semibold text-swiggy-ink">
                      {row.campus_express}
                    </td>
                    <td className="py-3 pl-3 text-right">
                      <span className="inline-block rounded-full bg-swiggy-green-light px-2.5 py-0.5 font-mono text-[11px] font-extrabold text-swiggy-green">
                        {row.delta_label}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Swiggy Student Stack Whitespace Strip + Phase 1 Go/No-Go 5-Gate Tracker */}
      <section className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Swiggy Student Stack Whitespace (Ansh's Verified Audit) */}
        <div className="rounded-3xl border border-swiggy-border bg-white p-5 shadow-card lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3.5">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-swiggy-orange" />
              <h2 className="font-display text-sm font-extrabold text-swiggy-ink">
                Swiggy Student Stack Whitespace — Why Campus Mode Complements, Not Duplicates
              </h2>
            </div>
            <span className="rounded-full bg-swiggy-orange-light px-2.5 py-0.5 font-mono text-[10px] font-bold text-swiggy-orange-dark">
              FULFILLMENT LAYER
            </span>
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <div className="rounded-2xl border border-swiggy-border bg-swiggy-cream/40 p-3">
              <div className="flex items-center justify-between text-[11px] font-extrabold text-swiggy-ink">
                <span>Bolt (≤2 km Wall)</span>
                <span className="font-mono text-[10px] text-swiggy-orange-dark">→ Express 5–16 km</span>
              </div>
              <p className="mt-1 text-[11px] text-swiggy-ink-muted leading-snug">
                10-min Bolt stops at 2 km &amp; misses offline hall canteens. Campus Express bridges 5–16 km town chains hot; Campus Eats digitizes 0–2 km canteens.
              </p>
            </div>
            <div className="rounded-2xl border border-swiggy-border bg-swiggy-cream/40 p-3">
              <div className="flex items-center justify-between text-[11px] font-extrabold text-swiggy-ink">
                <span>Eco Saver &amp; 99 Store</span>
                <span className="font-mono text-[10px] text-swiggy-orange-dark">→ Scheduled Waves</span>
              </div>
              <p className="mt-1 text-[11px] text-swiggy-ink-muted leading-snug">
                Opportunistic grouping (RHP p.233) times out on sparse remote campuses. Fixed cut-offs pool demand to hit break-even n* = 4 cleanly.
              </p>
            </div>
            <div className="rounded-2xl border border-swiggy-border bg-swiggy-cream/40 p-3">
              <div className="flex items-center justify-between text-[11px] font-extrabold text-swiggy-ink">
                <span>Toing &amp; One Lite</span>
                <span className="font-mono text-[10px] text-swiggy-green">→ CM1 +₹8 to +₹17</span>
              </div>
              <p className="mt-1 text-[11px] text-swiggy-ink-muted leading-snug">
                Toing excludes repeat delivery fees &amp; One Lite bleeds -₹34.8 solo CM1 (illustrative). Wave-fill compresses cost to R/n+H &lt; S.
              </p>
            </div>
            <div className="rounded-2xl border border-swiggy-border bg-swiggy-cream/40 p-3">
              <div className="flex items-center justify-between text-[11px] font-extrabold text-swiggy-ink">
                <span>Campus Streaks (4,800+)</span>
                <span className="font-mono text-[10px] text-swiggy-green">→ Budget-Neutral</span>
              </div>
              <p className="mt-1 text-[11px] text-swiggy-ink-muted leading-snug">
                Upgrades passive 24h cashback into synchronized wave-fill triggers without stacking extra subsidies on ₹0 delivery.
              </p>
            </div>
          </div>
        </div>

        {/* Phase 1 Go/No-Go 5-Gate Tracker */}
        <div className="rounded-3xl border border-swiggy-border bg-white p-5 shadow-card lg:col-span-5">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3.5">
            <div className="flex items-center gap-2">
              <Target className="h-4 w-4 text-swiggy-green" />
              <h2 className="font-display text-sm font-extrabold text-swiggy-ink">
                Phase 1 Go / No-Go 5-Gate Tracker
              </h2>
            </div>
            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-swiggy-green-light px-2.5 py-0.5 font-mono text-[10px] font-bold text-swiggy-green">
              <ShieldCheck className="h-3 w-3" />
              Readiness ≥75/100 → Top 50
            </span>
          </div>

          <div className="space-y-2 text-[11px]">
            {[
              { gate: "1. Wave Fill", target: "≥65% waves hit n ≥ 4 (n*) by Week 3" },
              { gate: "2. Thermal SLA", target: "≥90% audited parcels ≥60°C (<5% Cold)" },
              { gate: "3. Unit Econ", target: "Realized (R/n + H) ≤ 0.55×S & CM1 > 0" },
              { gate: "4. Hub Ops", target: "≥95% OTP handoffs & ≥80% Wk-4 canteen retention" },
              { gate: "5. Habit Lift", target: "≥2.2× weekly orders/active user vs control halls" },
            ].map((item) => (
              <div
                key={item.gate}
                className="flex flex-col gap-0.5 rounded-xl border border-swiggy-border bg-swiggy-cream/50 px-3 py-2 sm:flex-row sm:items-center sm:justify-between sm:gap-2"
              >
                <span className="font-display font-extrabold text-swiggy-ink shrink-0">
                  {item.gate}
                </span>
                <span className="font-mono text-[10px] font-semibold text-swiggy-ink-muted sm:text-right">
                  {item.target}
                </span>
              </div>
            ))}
          </div>
          <p className="mt-2.5 text-[10px] text-swiggy-ink-muted">
            Screens 2,800 non-metro Streaks campuses → Top 50 Tier-A1 (5–16 km, ≥3k residents). Hill/zero-chain campuses (e.g. IIT Mandi) stay Campus Eats only.
          </p>
        </div>
      </section>

      {/* Transparent Financial Integrity Disclaimer Footer */}
      <footer className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-300/70 bg-amber-50/80 px-5 py-3.5 text-xs text-amber-950">
        <div className="flex items-start gap-2.5">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
          <div>
            <strong>Prototype Simulation:</strong> {opsData.disclaimer}
          </div>
        </div>
        <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-amber-800">
          Team Sarvottam Munchies • IIT Kharagpur
        </span>
      </footer>
    </div>
  );
}

"use client";

import React, { useEffect, useState } from "react";
import {
  CheckCircle2,
  ChefHat,
  Clock,
  Flame,
  IndianRupee,
  KeyRound,
  Loader2,
  PackageCheck,
  RefreshCw,
  Sparkles,
  Store,
  Thermometer,
  Truck,
  Utensils,
} from "lucide-react";
import {
  markWaveArrived,
  rateHandoff,
  updateConsoleOrderStatus,
  verifyHandoffOtp,
} from "@/lib/api";
import type {
  CampusOrder,
  CampusPointConsoleResponse,
  OrderStatus,
} from "@/lib/types";
import { cn, formatINR } from "@/lib/utils";
import { ProvenanceBadge } from "./ProvenanceBadge";

export interface PostPickupRating {
  orderId: string;
  temp: "Hot" | "Warm" | "Cold";
  wait: "<2m" | "2-5m" | ">5m";
}

interface CampusPointConsoleTabProps {
  consoleData: CampusPointConsoleResponse | null;
  loading: boolean;
  onRefresh: () => void;
  prefillOtp: string | null;
  onClearPrefillOtp: () => void;
  onRatingSubmitted: (rating: PostPickupRating) => void;
}

export function CampusPointConsoleTab({
  consoleData,
  loading,
  onRefresh,
  prefillOtp,
  onClearPrefillOtp,
  onRatingSubmitted,
}: CampusPointConsoleTabProps) {
  const [otpInput, setOtpInput] = useState("");
  const [verifyingOtp, setVerifyingOtp] = useState(false);
  const [arrivingWaveId, setArrivingWaveId] = useState<string | null>(null);
  const [updatingOrderId, setUpdatingOrderId] = useState<string | null>(null);
  const [otpFeedback, setOtpFeedback] = useState<{
    type: "success" | "error";
    message: string;
    order?: CampusOrder;
  } | null>(null);
  const [earningsPulse, setEarningsPulse] = useState(false);

  // Slide 3/4 Post-Pickup Rating micro-card state
  const [ratingTargetOrder, setRatingTargetOrder] = useState<CampusOrder | null>(null);
  const [selectedTemp, setSelectedTemp] = useState<"Hot" | "Warm" | "Cold">("Hot");
  const [selectedWait, setSelectedWait] = useState<"<2m" | "2-5m" | ">5m">("<2m");
  const [ratingSaved, setRatingSaved] = useState(false);
  const [ratingOrderId, setRatingOrderId] = useState<string | null>(null);

  useEffect(() => {
    if (prefillOtp) {
      setOtpInput(prefillOtp);
      onClearPrefillOtp();
    }
  }, [prefillOtp, onClearPrefillOtp]);

  // Clear stale hall-specific feedback and rating prompts when switching halls
  useEffect(() => {
    setOtpFeedback(null);
    setRatingTargetOrder(null);
    setRatingSaved(false);
  }, [consoleData?.hall.id]);

  if (!consoleData) {
    return (
      <div className="rounded-3xl border border-swiggy-border bg-white p-10 text-center text-sm text-swiggy-ink-muted">
        Loading Campus Point Operator KDS…
      </div>
    );
  }

  const { hall, incoming_waves, wave_orders, eats_orders, stats } = consoleData;

  const latestPendingWaveOrder = wave_orders.find((o) => o.status !== "handed_off");

  async function handleWaveArrive(waveId: string, expectedTemp: number) {
    setArrivingWaveId(waveId);
    setOtpFeedback(null);
    try {
      await markWaveArrived(waveId, hall.id, expectedTemp);
      onRefresh();
    } finally {
      setArrivingWaveId(null);
    }
  }

  async function handleVerifyOtp(e: React.FormEvent) {
    e.preventDefault();
    const cleaned = otpInput.trim();
    if (cleaned.length !== 4) {
      setOtpFeedback({
        type: "error",
        message: "Enter a valid 4-digit student pickup OTP.",
      });
      return;
    }
    setVerifyingOtp(true);
    setOtpFeedback(null);
    try {
      const res = await verifyHandoffOtp({ otp: cleaned, hall_id: hall.id });
      setOtpFeedback({
        type: "success",
        message: res.message,
        order: res.order,
      });
      setOtpInput("");
      setEarningsPulse(true);
      setTimeout(() => setEarningsPulse(false), 1800);
      setRatingTargetOrder(res.order);
      setSelectedTemp("Hot");
      setSelectedWait("<2m");
      setRatingSaved(false);
      onRefresh();
    } catch (err) {
      setOtpFeedback({
        type: "error",
        message:
          err instanceof Error
            ? err.message
            : "Invalid OTP or parcel already handed off.",
      });
    } finally {
      setVerifyingOtp(false);
    }
  }

  async function handleAdvanceEatsOrder(order: CampusOrder) {
    const nextMap: Record<string, OrderStatus> = {
      queued: "preparing",
      confirmed: "preparing",
      preparing: "ready_for_pickup",
      ready_for_pickup: "handed_off",
    };
    const nextStatus = nextMap[order.status];
    if (!nextStatus) return;

    setUpdatingOrderId(order.id);
    try {
      await updateConsoleOrderStatus(order.id, nextStatus);
      onRefresh();
    } finally {
      setUpdatingOrderId(null);
    }
  }

  async function handleSaveRating() {
    if (!ratingTargetOrder) return;
    const waitMinsMap: Record<"<2m" | "2-5m" | ">5m", number> = {
      "<2m": 1,
      "2-5m": 3,
      ">5m": 6,
    };
    try {
      await rateHandoff({
        order_id: ratingTargetOrder.id,
        rating_temp: selectedTemp.toLowerCase() as "hot" | "warm" | "cold",
        wait_mins: waitMinsMap[selectedWait],
      });
    } catch {
      // keep smooth client-side state even if offline
    }
    onRatingSubmitted({
      orderId: ratingTargetOrder.id,
      temp: selectedTemp,
      wait: selectedWait,
    });
    setRatingSaved(true);
    onRefresh();
  }

  async function handleQuickInlineRate(order: CampusOrder, temp: "Hot" | "Warm" | "Cold") {
    setRatingOrderId(order.id);
    try {
      await rateHandoff({
        order_id: order.id,
        rating_temp: temp.toLowerCase() as "hot" | "warm" | "cold",
        wait_mins: 1,
      });
    } catch {
      // keep smooth client-side state even if offline
    } finally {
      setRatingOrderId(null);
    }
    onRatingSubmitted({
      orderId: order.id,
      temp,
      wait: "<2m",
    });
    onRefresh();
  }

  const nextActionLabel: Record<string, string> = {
    queued: "Start Preparing",
    confirmed: "Start Preparing",
    preparing: "Mark Ready for Pickup",
    ready_for_pickup: "Complete Pickup ✓",
  };

  return (
    <div className="space-y-5 animate-fade-up">
      {/* KDS Operator Header & Live Earnings Strip */}
      <section className="rounded-3xl bg-swiggy-ink p-5 text-white shadow-lg">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-swiggy-orange text-white shadow-orange-glow">
              <Store className="h-5 w-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-swiggy-orange">
                  Zero-Capex Human Smart Locker • Tablet KDS
                </span>
                <ProvenanceBadge
                  source="campus_mode_sim"
                  compact
                  className="bg-amber-500/20 text-amber-200 border-amber-400/40"
                />
              </div>
              <h1 className="font-display text-xl font-extrabold sm:text-2xl">
                {hall.campus_point_name}
              </h1>
            </div>
          </div>

          <button
            type="button"
            onClick={onRefresh}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/10 px-3.5 py-2 text-xs font-bold text-white hover:bg-white/20"
          >
            <RefreshCw className={cn("h-3.5 w-3.5", loading && "animate-spin")} />
            Sync Console
          </button>
        </div>

        {/* 4 Live Operator KPIs */}
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-2xl border border-white/10 bg-white/5 p-3.5">
            <div className="text-[11px] font-semibold text-slate-400">Parcels Today</div>
            <div className="mt-1 font-mono text-2xl font-extrabold text-white">
              {stats.total_parcels_today}
            </div>
            <div className="text-[10px] text-slate-400">1-stop hot-box drops</div>
          </div>
          <div className="rounded-2xl border border-white/10 bg-white/5 p-3.5">
            <div className="text-[11px] font-semibold text-slate-400">Verified Handoffs</div>
            <div className="mt-1 font-mono text-2xl font-extrabold text-swiggy-green">
              {stats.verified_handoffs}
            </div>
            <div className="text-[10px] text-slate-400">
              {stats.pending_handoffs} awaiting OTP
            </div>
          </div>
          <div className="rounded-2xl border border-white/10 bg-white/5 p-3.5">
            <div className="text-[11px] font-semibold text-slate-400">Active Eats Queue</div>
            <div className="mt-1 font-mono text-2xl font-extrabold text-swiggy-orange">
              {stats.active_eats_queue}
            </div>
            <div className="text-[10px] text-slate-400">Pre-paid zero-queue tickets</div>
          </div>
          <div
            className={cn(
              "rounded-2xl border p-3.5 transition-all duration-300",
              earningsPulse
                ? "border-emerald-400 bg-emerald-500/25 ring-2 ring-emerald-400/50 scale-[1.02]"
                : "border-emerald-500/30 bg-emerald-950/40"
            )}
          >
            <div className="flex items-center justify-between gap-1.5">
              <span className="text-[11px] font-semibold text-emerald-200">
                Canteen Handoff Earnings
              </span>
              <span className="whitespace-nowrap shrink-0 rounded bg-emerald-500/25 px-1.5 py-0.5 font-mono text-[10px] font-bold text-emerald-300">
                +₹{stats.handoff_fee_per_parcel_inr}/drop
              </span>
            </div>
            <div className="mt-1 flex items-baseline gap-1.5 font-mono text-2xl font-extrabold text-emerald-300">
              <IndianRupee className="h-5 w-5" />
              <span>{stats.handoff_earnings_inr}</span>
              {earningsPulse && (
                <span className="text-xs font-extrabold text-white animate-bounce">
                  +₹{stats.handoff_fee_per_parcel_inr}!
                </span>
              )}
            </div>
            <div className="text-[10px] text-emerald-200/80">
              Incremental passive counter income
            </div>
          </div>
        </div>
      </section>

      {/* Two-Column Clean Tablet KDS Layout */}
      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
        {/* LEFT COLUMN (7 cols): Incoming Campus Express Waves + 4-Digit OTP Verification */}
        <div className="space-y-4 lg:col-span-7">
          {/* Incoming Express Waves Card */}
          <div className="rounded-3xl border border-swiggy-border bg-white p-5 shadow-card">
            <div className="flex items-center justify-between gap-2 mb-3.5">
              <div className="flex items-center gap-2">
                <Truck className="h-4 w-4 text-swiggy-orange" />
                <h2 className="font-display text-base font-extrabold text-swiggy-ink">
                  Incoming Campus Express Waves
                </h2>
              </div>
              <span className="font-mono text-[11px] font-semibold text-swiggy-ink-muted">
                1-Tap Wave Arrival Check-In
              </span>
            </div>

            <div className="space-y-3">
              {incoming_waves.map((w) => {
                const arrived = w.status === "arrived";
                return (
                  <div
                    key={w.wave_id}
                    className={cn(
                      "flex flex-wrap items-center justify-between gap-3 rounded-2xl border p-4 transition",
                      arrived
                        ? "border-emerald-300 bg-swiggy-green-light/40"
                        : "border-swiggy-border bg-swiggy-cream/50"
                    )}
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-display text-sm font-extrabold text-swiggy-ink">
                          {w.wave_name}
                        </span>
                        <span
                          className={cn(
                            "rounded-full px-2 py-0.5 font-mono text-[10px] font-bold uppercase",
                            arrived
                              ? "bg-swiggy-green text-white"
                              : "bg-swiggy-orange-light text-swiggy-orange-dark"
                          )}
                        >
                          {arrived ? "Arrived at Hub ✓" : `ETA ${w.eta_campus_point}`}
                        </span>
                      </div>
                      <div className="text-xs text-swiggy-ink-muted">
                        <strong>{w.total_wave_orders} parcels in wave</strong> ({w.total_parcels_for_hall} for {hall.code}) • {w.rider_name} •{" "}
                        <span className="font-mono">{w.hot_box_id}</span>
                      </div>
                      <div className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold text-swiggy-green">
                        <Thermometer className="h-3.5 w-3.5" />
                        Hot-Box Probe: {w.expected_arrival_c.toFixed(1)}°C Verified Hot
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={arrived || arrivingWaveId === w.wave_id}
                      onClick={() => handleWaveArrive(w.wave_id, w.expected_arrival_c)}
                      className={cn(
                        "inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-extrabold transition",
                        arrived
                          ? "bg-emerald-100 text-emerald-800 cursor-default"
                          : "bg-swiggy-orange text-white shadow-orange-glow hover:bg-swiggy-orange-dark"
                      )}
                    >
                      {arrivingWaveId === w.wave_id ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <PackageCheck className="h-4 w-4" />
                      )}
                      {arrived
                        ? "Wave Checked In"
                        : `Mark Wave Arrived (${w.expected_arrival_c.toFixed(1)}°C)`}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 4-Digit Student OTP Verification Box */}
          <div className="rounded-3xl border-2 border-swiggy-orange/40 bg-white p-5 shadow-card">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-swiggy-orange-light text-swiggy-orange">
                  <KeyRound className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="font-display text-sm font-extrabold text-swiggy-ink">
                    4-Digit Student OTP Verification &amp; Handoff
                  </h3>
                  <p className="text-[11px] text-swiggy-ink-muted">
                    Verifying student OTP marks parcel handed off &amp; credits +₹{hall.handoff_fee_inr} to canteen
                  </p>
                </div>
              </div>

              {latestPendingWaveOrder && (
                <button
                  type="button"
                  onClick={() => setOtpInput(latestPendingWaveOrder.pickup_otp)}
                  className="inline-flex items-center gap-1 rounded-full border border-swiggy-orange/40 bg-swiggy-orange-light px-3 py-1 font-mono text-[11px] font-bold text-swiggy-orange-dark hover:bg-swiggy-orange hover:text-white transition"
                >
                  <Sparkles className="h-3 w-3" />
                  Fill Latest Demo OTP ({latestPendingWaveOrder.pickup_otp})
                </button>
              )}
            </div>

            <form onSubmit={handleVerifyOtp} className="mt-4 flex flex-wrap gap-2.5 sm:flex-nowrap">
              <input
                type="text"
                inputMode="numeric"
                maxLength={4}
                value={otpInput}
                onChange={(e) => setOtpInput(e.target.value.replace(/\D/g, "").slice(0, 4))}
                placeholder="Enter 4-digit OTP (e.g. 4829)"
                className="w-full rounded-2xl border-2 border-swiggy-border bg-swiggy-cream/60 px-4 py-3 font-mono text-xl font-extrabold tracking-[0.25em] text-swiggy-ink placeholder:text-sm placeholder:tracking-normal placeholder:font-sans placeholder:font-normal placeholder:text-swiggy-ink-muted focus:border-swiggy-orange focus:bg-white focus:outline-none"
              />
              <button
                type="submit"
                disabled={verifyingOtp || otpInput.length !== 4}
                className="inline-flex w-full shrink-0 items-center justify-center gap-2 rounded-2xl bg-swiggy-green px-6 py-3 font-display text-sm font-extrabold text-white shadow-md transition hover:bg-emerald-700 disabled:opacity-50 sm:w-auto"
              >
                {verifyingOtp ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <CheckCircle2 className="h-4 w-4" />
                )}
                Verify &amp; Hand Off (+₹{hall.handoff_fee_inr})
              </button>
            </form>

            {otpFeedback && (
              <div
                className={cn(
                  "mt-3 rounded-2xl border p-3.5 text-xs font-semibold animate-fade-up",
                  otpFeedback.type === "success"
                    ? "border-emerald-300 bg-swiggy-green-light text-emerald-900"
                    : "border-red-200 bg-red-50 text-red-700"
                )}
              >
                {otpFeedback.message}
              </div>
            )}

            {/* Slide 3/4 Post-Pickup Temperature & Wait Time Rating Micro-Card */}
            {ratingTargetOrder && (
              <div className="mt-4 rounded-2xl border border-swiggy-orange/35 bg-gradient-to-br from-swiggy-orange-light/50 to-white p-4 animate-fade-up">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 font-display text-xs font-extrabold text-swiggy-ink">
                    <Flame className="h-4 w-4 text-swiggy-orange" />
                    Post-Pickup Student Quality Check ({ratingTargetOrder.student_name})
                  </div>
                  <span className="font-mono text-[10px] font-bold text-swiggy-ink-muted">
                    Feeds Live Ops Hot-SLA
                  </span>
                </div>

                {ratingSaved ? (
                  <div className="mt-2.5 flex items-center gap-2 text-xs font-bold text-swiggy-green">
                    <CheckCircle2 className="h-4 w-4" />
                    Logged: {selectedTemp} Food • {selectedWait} Counter Wait — Swiggy Ops live quality telemetry updated!
                  </div>
                ) : (
                  <div className="mt-3 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[11px] font-bold text-swiggy-ink-muted">
                        Food Temperature:
                      </span>
                      <div className="flex gap-1.5">
                        {(["Hot", "Warm", "Cold"] as const).map((t) => (
                          <button
                            key={t}
                            type="button"
                            onClick={() => setSelectedTemp(t)}
                            className={cn(
                              "rounded-lg border px-3 py-1 text-xs font-bold transition",
                              selectedTemp === t
                                ? t === "Hot"
                                  ? "border-swiggy-green bg-swiggy-green text-white"
                                  : t === "Warm"
                                    ? "border-amber-500 bg-amber-500 text-white"
                                    : "border-blue-500 bg-blue-500 text-white"
                                : "border-swiggy-border bg-white text-swiggy-ink"
                            )}
                          >
                            {t === "Hot" ? "🔥 Hot (≥62°C)" : t === "Warm" ? "Warm" : "❄️ Cold"}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[11px] font-bold text-swiggy-ink-muted">
                        Pickup Wait Time:
                      </span>
                      <div className="flex gap-1.5">
                        {(["<2m", "2-5m", ">5m"] as const).map((w) => (
                          <button
                            key={w}
                            type="button"
                            onClick={() => setSelectedWait(w)}
                            className={cn(
                              "rounded-lg border px-3 py-1 font-mono text-xs font-bold transition",
                              selectedWait === w
                                ? "border-swiggy-ink bg-swiggy-ink text-white"
                                : "border-swiggy-border bg-white text-swiggy-ink"
                            )}
                          >
                            {w}
                          </button>
                        ))}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={handleSaveRating}
                      className="w-full rounded-xl bg-swiggy-orange py-2 text-xs font-extrabold text-white hover:bg-swiggy-orange-dark"
                    >
                      Submit 1-Tap Temp &amp; Wait Rating
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Express Wave Parcels List for this Hall */}
            <div className="mt-5 space-y-2">
              <div className="text-[11px] font-bold uppercase tracking-wider text-swiggy-ink-muted">
                Express Parcels Assigned to {hall.code} Campus Point ({wave_orders.length})
              </div>
              {wave_orders.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-swiggy-border p-4 text-center text-xs text-swiggy-ink-muted">
                  No Express parcels yet for {hall.code}. Confirm an order in Tab 1 to watch it land here live!
                </div>
              ) : (
                wave_orders.map((ord) => {
                  const done = ord.status === "handed_off";
                  return (
                    <div
                      key={ord.id}
                      className={cn(
                        "flex flex-wrap items-center justify-between gap-2 rounded-2xl border p-3 text-xs transition",
                        done
                          ? "border-emerald-200 bg-emerald-50/60"
                          : ord.status === "arrived_at_hub"
                            ? "border-swiggy-orange/40 bg-swiggy-orange-light/30"
                            : "border-swiggy-border bg-white"
                      )}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-display font-bold text-swiggy-ink">
                            {ord.student_name}
                          </span>
                          <span className="font-mono text-[10px] text-swiggy-ink-muted">
                            {ord.student_roll}
                          </span>
                          <span
                            className={cn(
                              "rounded-full px-2 py-0.5 font-mono text-[10px] font-bold",
                              done
                                ? "bg-swiggy-green text-white"
                                : ord.status === "arrived_at_hub"
                                  ? "bg-swiggy-orange text-white"
                                  : "bg-slate-100 text-slate-600"
                            )}
                          >
                            {done
                              ? "Handed Off ✓"
                              : ord.status === "arrived_at_hub"
                                ? "At Hub • Ready"
                                : "In Wave"}
                          </span>
                        </div>
                        <div className="mt-0.5 truncate text-[11px] text-swiggy-ink-muted">
                          {ord.items.map((i) => `${i.quantity}× ${i.name}`).join(", ")}
                          {ord.instamart_addons.length > 0 &&
                            ` + ${ord.instamart_addons.map((a) => a.name).join(", ")}`}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {!done ? (
                          <button
                            type="button"
                            onClick={() => setOtpInput(ord.pickup_otp)}
                            title="Click to populate this order's demo OTP"
                            className="rounded-lg border border-swiggy-border bg-swiggy-cream px-2.5 py-1 font-mono text-xs font-extrabold text-swiggy-ink hover:border-swiggy-orange"
                          >
                            OTP {ord.pickup_otp}
                          </button>
                        ) : (
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="font-mono text-[11px] font-bold text-swiggy-green">
                              +₹{ord.handoff_fee_inr} credited
                            </span>
                            {ord.rating_temp ? (
                              <span className="rounded-full border border-emerald-300 bg-white px-2 py-0.5 font-mono text-[10px] font-bold text-swiggy-green">
                                {ord.rating_temp === "hot"
                                  ? "🔥 Rated Hot"
                                  : ord.rating_temp === "warm"
                                    ? "Rated Warm"
                                    : "❄️ Rated Cold"}
                              </span>
                            ) : (
                              <div className="inline-flex items-center gap-1 rounded-xl border border-swiggy-orange/30 bg-white px-1.5 py-0.5">
                                <span className="text-[10px] font-bold text-swiggy-ink-muted pr-0.5">
                                  Rate temp:
                                </span>
                                {(["Hot", "Warm", "Cold"] as const).map((t) => (
                                  <button
                                    key={t}
                                    type="button"
                                    disabled={ratingOrderId === ord.id}
                                    onClick={() => handleQuickInlineRate(ord, t)}
                                    className={cn(
                                      "rounded-md px-1.5 py-0.5 text-[10px] font-bold transition disabled:opacity-50",
                                      t === "Hot"
                                        ? "bg-swiggy-green-light text-swiggy-green hover:bg-swiggy-green hover:text-white"
                                        : t === "Warm"
                                          ? "bg-amber-50 text-amber-800 hover:bg-amber-500 hover:text-white"
                                          : "bg-blue-50 text-blue-700 hover:bg-blue-600 hover:text-white"
                                    )}
                                  >
                                    {t === "Hot" ? "🔥 Hot" : t}
                                  </button>
                                ))}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN (5 cols): Campus Eats Pre-Order KDS Queue */}
        <div className="lg:col-span-5">
          <div className="rounded-3xl border border-swiggy-border bg-white p-5 shadow-card">
            <div className="flex items-center justify-between gap-2 mb-4">
              <div className="flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-swiggy-cream text-swiggy-orange">
                  <ChefHat className="h-4 w-4" />
                </div>
                <div>
                  <h2 className="font-display text-base font-extrabold text-swiggy-ink">
                    Campus Eats Pre-Order Queue
                  </h2>
                  <p className="text-[11px] text-swiggy-ink-muted">
                    1-tap KDS progression: Queued → Preparing → Ready
                  </p>
                </div>
              </div>
              <span className="rounded-full bg-swiggy-cream px-2.5 py-1 font-mono text-xs font-bold text-swiggy-ink">
                {eats_orders.length} tickets
              </span>
            </div>

            <div className="space-y-3">
              {eats_orders.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-swiggy-border p-6 text-center text-xs text-swiggy-ink-muted">
                  No Campus Eats pre-orders yet. Pre-order from Tikka or a Hall Night Canteen in Tab 2!
                </div>
              ) : (
                eats_orders.map((ord) => {
                  const done = ord.status === "handed_off";
                  const label = nextActionLabel[ord.status];
                  return (
                    <div
                      key={ord.id}
                      className={cn(
                        "rounded-2xl border p-4 transition",
                        done
                          ? "border-emerald-200 bg-emerald-50/40 opacity-75"
                          : ord.status === "ready_for_pickup"
                            ? "border-swiggy-green bg-swiggy-green-light/40"
                            : ord.status === "preparing"
                              ? "border-amber-300 bg-amber-50/40"
                              : "border-swiggy-border bg-white"
                      )}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-1.5">
                            <Utensils className="h-3.5 w-3.5 text-swiggy-orange" />
                            <span className="font-display text-xs font-extrabold text-swiggy-ink">
                              {ord.outlet_name || "Campus Canteen"}
                            </span>
                          </div>
                          <div className="mt-0.5 text-xs font-bold text-swiggy-ink">
                            {ord.student_name}{" "}
                            <span className="font-mono text-[11px] font-normal text-swiggy-ink-muted">
                              ({ord.student_roll})
                            </span>
                          </div>
                        </div>

                        <span
                          className={cn(
                            "rounded-full px-2.5 py-0.5 font-mono text-[10px] font-extrabold uppercase",
                            done
                              ? "bg-swiggy-green text-white"
                              : ord.status === "ready_for_pickup"
                                ? "bg-swiggy-green text-white"
                                : ord.status === "preparing"
                                  ? "bg-amber-500 text-white"
                                  : "bg-swiggy-ink text-white"
                          )}
                        >
                          {ord.status.replace(/_/g, " ")}
                        </span>
                      </div>

                      <div className="mt-2 rounded-xl bg-swiggy-cream/70 p-2.5 text-xs text-swiggy-ink space-y-1">
                        {ord.items.map((item) => (
                          <div key={item.item_id} className="flex justify-between">
                            <span className="font-semibold">
                              {item.quantity}× {item.name}
                            </span>
                            <span className="font-mono text-swiggy-ink-muted">
                              {formatINR(item.price_inr * item.quantity)}
                            </span>
                          </div>
                        ))}
                      </div>

                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1 font-mono text-[11px] text-swiggy-ink-muted">
                          <Clock className="h-3 w-3 text-swiggy-orange" />
                          {ord.pickup_slot || "Immediate Pickup"} • OTP {ord.pickup_otp}
                        </span>

                        {!done && label && (
                          <button
                            type="button"
                            disabled={updatingOrderId === ord.id}
                            onClick={() => handleAdvanceEatsOrder(ord)}
                            className={cn(
                              "inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-extrabold text-white transition",
                              ord.status === "ready_for_pickup"
                                ? "bg-swiggy-green hover:bg-emerald-700"
                                : ord.status === "preparing"
                                  ? "bg-swiggy-orange hover:bg-swiggy-orange-dark"
                                  : "bg-swiggy-ink hover:bg-swiggy-orange"
                            )}
                          >
                            {updatingOrderId === ord.id && (
                              <Loader2 className="h-3 w-3 animate-spin" />
                            )}
                            {label}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

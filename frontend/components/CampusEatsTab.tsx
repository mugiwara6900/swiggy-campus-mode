"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  Clock,
  Footprints,
  MapPin,
  Minus,
  Moon,
  Plus,
  Sparkles,
  Star,
  Sun,
  Sunset,
  Timer,
  Truck,
  Zap,
} from "lucide-react";
import type {
  BreakSlot,
  CampusOutlet,
  CartItemInput,
  Hall,
  InstamartAddon,
  LocalCartItem,
  MenuItem,
  TimeSlot,
} from "@/lib/types";
import { cn, formatINR } from "@/lib/utils";
import { ProvenanceBadge, VegBadge } from "./ProvenanceBadge";

interface CampusEatsTabProps {
  hall: Hall;
  timeSlot: TimeSlot;
  onSelectTimeSlot: (slot: TimeSlot) => void;
  outlets: CampusOutlet[];
  breakSlots: BreakSlot[];
  instamartAddons: InstamartAddon[];
  cartItems: LocalCartItem[];
  instamartCart: CartItemInput[];
  onAddEatsItem: (
    outlet: CampusOutlet,
    item: MenuItem,
    pickupSlot: string,
    deliveryMode: "skip_queue_pickup" | "cross_hall_drop"
  ) => void;
  onUpdateCartQty: (itemId: string, delta: number) => void;
  onAddInstamartAddon: (addon: InstamartAddon) => void;
}

export function CampusEatsTab({
  hall,
  timeSlot,
  onSelectTimeSlot,
  outlets,
  breakSlots,
  instamartAddons,
  cartItems,
  onAddEatsItem,
  onUpdateCartQty,
  onAddInstamartAddon,
}: CampusEatsTabProps) {
  const [selectedBreakSlot, setSelectedBreakSlot] = useState<string>(
    breakSlots[0]?.label || "12:00 PM Nalanda Break"
  );
  const [deliveryMode, setDeliveryMode] = useState<"skip_queue_pickup" | "cross_hall_drop">(
    "skip_queue_pickup"
  );
  const [sortBy, setSortBy] = useState<"fastest" | "rating">("fastest");
  const [vegOnly, setVegOnly] = useState(false);

  const isNight = timeSlot === "night";
  const isEvening = timeSlot === "evening";

  useEffect(() => {
    if (breakSlots.length > 0 && !breakSlots.some((s) => s.label === selectedBreakSlot)) {
      setSelectedBreakSlot(breakSlots[0].label);
    }
  }, [breakSlots, selectedBreakSlot]);

  const sortedOutlets = useMemo(() => {
    const list = [...outlets];
    if (sortBy === "fastest") {
      list.sort((a, b) => a.preorder_pickup_mins - b.preorder_pickup_mins);
    } else {
      list.sort((a, b) => b.rating - a.rating);
    }
    return list;
  }, [outlets, sortBy]);

  function getItemQty(itemId: string) {
    return cartItems.find((i) => i.item_id === itemId)?.quantity ?? 0;
  }

  const activeSlotLabel = isNight
    ? deliveryMode === "cross_hall_drop"
      ? `Next 20m Cross-Hall Wave to ${hall.code}`
      : "Immediate Skip-Queue Counter Pickup"
    : selectedBreakSlot;

  return (
    <div className="space-y-6 animate-fade-up">
      {/* Contextual Day vs Night Banner */}
      <section
        className={cn(
          "relative overflow-hidden rounded-3xl p-6 shadow-lg transition-colors",
          isNight
            ? "bg-gradient-to-br from-[#141724] via-[#1C1F26] to-[#281E1A] text-white"
            : "bg-gradient-to-br from-white via-swiggy-cream to-swiggy-orange-light/70 border border-swiggy-border text-swiggy-ink"
        )}
      >
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-display text-[11px] font-extrabold uppercase tracking-wider",
                  isNight
                    ? "bg-swiggy-orange text-white"
                    : "bg-swiggy-ink text-white"
                )}
              >
                {isNight ? (
                  <>
                    <Moon className="h-3.5 w-3.5" />
                    Hall Night Canteen Network (10 PM – 3 AM)
                  </>
                ) : isEvening ? (
                  <>
                    <Sunset className="h-3.5 w-3.5 text-swiggy-orange" />
                    Evening Campus Eats &amp; Dinner Pre-Order
                  </>
                ) : (
                  <>
                    <Sun className="h-3.5 w-3.5 text-swiggy-orange" />
                    Daytime Campus Eats &amp; Class-Break Pre-Order
                  </>
                )}
              </span>
              <ProvenanceBadge
                source="campus_mode_sim"
                compact
                className={isNight ? "bg-amber-500/20 text-amber-200 border-amber-400/40" : ""}
              />
            </div>

            <h1 className="font-display text-2xl font-extrabold tracking-tight sm:text-3xl">
              {isNight
                ? "Iconic IIT KGP Hall Night Canteens — Zero Midnight Queues."
                : isEvening
                  ? "Skip the 7:30 PM evening rush at Tikka, PFC, Sahara & Chhedi's."
                  : "Skip the 22-minute class-break rush at Tikka, Tech Market & Nalanda."}
            </h1>
            <p className={cn("text-sm leading-relaxed", isNight ? "text-slate-300" : "text-swiggy-ink-muted")}>
              {isNight
                ? "LLR, Patel, Azad, Nehru, RP, HJB & Chhedi's brought online for the first time. Pre-order for instant counter pickup or bundle a ₹10 cross-hall runner drop to " +
                  hall.code +
                  " Hall."
                : isEvening
                  ? "Evening campus counters & early-open Chhedi's at ₹0 pickup fee. Pre-order before heading back from labs or society meets and grab hot food off the OTP shelf."
                  : "Grubhub-style live queue bypass built for IIT KGP's 55-minute class schedule. Order during lecture, walk straight to the OTP shelf when the bell rings."}
            </p>
          </div>

          {/* Quick Day/Night Flip Shortcut */}
          <div className="flex flex-col items-end gap-2">
            <button
              type="button"
              onClick={() => onSelectTimeSlot(isNight ? "day" : "night")}
              className={cn(
                "inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold transition",
                isNight
                  ? "bg-white/10 text-white hover:bg-white/20 border border-white/15"
                  : "bg-swiggy-ink text-white hover:bg-swiggy-orange"
              )}
            >
              {isNight ? (
                <>
                  <Sun className="h-3.5 w-3.5 text-swiggy-orange" />
                  Switch to 12:15 PM Class Break
                </>
              ) : (
                <>
                  <Moon className="h-3.5 w-3.5 text-swiggy-orange" />
                  Flip to 11:30 PM Hall Night Canteens
                </>
              )}
            </button>
            <span className={cn("font-mono text-[11px]", isNight ? "text-slate-400" : "text-swiggy-ink-muted")}>
              {sortedOutlets.length} campus outlets open right now
            </span>
          </div>
        </div>

        {/* Break Slot Picker (Day/Evening) OR Pickup vs Cross-Hall Drop Toggle (Night) */}
        <div className="mt-5">
          {!isNight ? (
            <div className="space-y-2">
              <div className="text-[11px] font-bold uppercase tracking-wider text-swiggy-ink-muted">
                {isEvening ? "Select Evening Pickup Slot" : "Select Class-Break Pre-Order Slot"}
              </div>
              <div className="flex flex-wrap gap-2">
                {breakSlots.map((slot) => {
                  const active = selectedBreakSlot === slot.label;
                  return (
                    <button
                      key={slot.id}
                      type="button"
                      onClick={() => setSelectedBreakSlot(slot.label)}
                      className={cn(
                        "flex items-center gap-2 rounded-2xl border px-3.5 py-2 text-left transition-all",
                        active
                          ? "border-swiggy-orange bg-swiggy-orange text-white shadow-orange-glow"
                          : "border-swiggy-border bg-white text-swiggy-ink hover:border-swiggy-orange/50"
                      )}
                    >
                      <Clock className={cn("h-4 w-4", active ? "text-white" : "text-swiggy-orange")} />
                      <div>
                        <div className="text-xs font-extrabold">{slot.label}</div>
                        <div
                          className={cn(
                            "font-mono text-[10px]",
                            active ? "text-white/90" : "text-swiggy-ink-muted"
                          )}
                        >
                          Ready {slot.pickup_time} • {slot.drop_zone} • Cut-off in {slot.cutoff_mins_left}m
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-3">
              <div className="inline-flex rounded-2xl border border-white/15 bg-white/5 p-1">
                <button
                  type="button"
                  onClick={() => setDeliveryMode("skip_queue_pickup")}
                  className={cn(
                    "flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition",
                    deliveryMode === "skip_queue_pickup"
                      ? "bg-swiggy-orange text-white shadow-sm"
                      : "text-slate-300 hover:text-white"
                  )}
                >
                  <Footprints className="h-3.5 w-3.5" />
                  Skip-the-Queue Pickup (₹0 Fee)
                </button>
                <button
                  type="button"
                  onClick={() => setDeliveryMode("cross_hall_drop")}
                  className={cn(
                    "flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition",
                    deliveryMode === "cross_hall_drop"
                      ? "bg-swiggy-orange text-white shadow-sm"
                      : "text-slate-300 hover:text-white"
                  )}
                >
                  <Truck className="h-3.5 w-3.5" />
                  Cross-Hall Wave Drop to {hall.code} (₹10)
                </button>
              </div>
              <span className="text-xs text-slate-300">
                Active mode: <strong className="text-white">{activeSlotLabel}</strong>
              </span>
            </div>
          )}
        </div>
      </section>

      {/* Sort & Filter Bar (Grubhub Fastest for Class Break) */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSortBy("fastest")}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-bold transition",
              sortBy === "fastest"
                ? "border-swiggy-ink bg-swiggy-ink text-white"
                : "border-swiggy-border bg-white text-swiggy-ink hover:border-swiggy-ink/40"
            )}
          >
            <Timer className="h-3.5 w-3.5 text-swiggy-orange" />
            Fastest for {isNight ? "Midnight Pickup" : isEvening ? "Evening Pickup" : "Class Break"}
          </button>
          <button
            type="button"
            onClick={() => setSortBy("rating")}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-bold transition",
              sortBy === "rating"
                ? "border-swiggy-ink bg-swiggy-ink text-white"
                : "border-swiggy-border bg-white text-swiggy-ink hover:border-swiggy-ink/40"
            )}
          >
            <Star className="h-3.5 w-3.5 text-swiggy-amber" />
            Highest Rated
          </button>
          <button
            type="button"
            onClick={() => setVegOnly((v) => !v)}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-bold transition",
              vegOnly
                ? "border-swiggy-green bg-swiggy-green-light text-swiggy-green"
                : "border-swiggy-border bg-white text-swiggy-ink hover:border-swiggy-green/50"
            )}
          >
            <VegBadge isVeg />
            Pure Veg Only
          </button>
        </div>

        <div className="text-xs font-semibold text-swiggy-ink-muted">
          Showing authentic IIT KGP menus • ₹45 – ₹155 campus pricing
        </div>
      </div>

      {/* Campus Eats Outlet Grid */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        {sortedOutlets.map((outlet) => {
          const filteredMenu = vegOnly ? outlet.menu.filter((m) => m.is_veg) : outlet.menu;
          if (filteredMenu.length === 0) return null;

          return (
            <div
              key={outlet.id}
              className="flex flex-col overflow-hidden rounded-3xl border border-swiggy-border bg-white shadow-card transition hover:shadow-card-hover"
            >
              {/* Grubhub-Style Live Queue Bypass Ribbon */}
              <div className="flex flex-wrap items-center justify-between gap-2 bg-swiggy-green-light/85 px-4 py-2 border-b border-emerald-200/70">
                <div className="flex items-center gap-1.5 font-mono text-xs font-extrabold text-swiggy-green">
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>
                    Walk-in ~{outlet.walk_in_queue_mins}m → Pre-Order {outlet.preorder_pickup_mins}m
                  </span>
                </div>
                <span className="rounded-full bg-swiggy-green px-2.5 py-0.5 font-mono text-[10px] font-extrabold text-white">
                  SAVE {outlet.time_saved_mins} MIN
                </span>
              </div>

              {/* Outlet Meta */}
              <div className="p-4 pb-3 border-b border-swiggy-border/70">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-display text-base font-extrabold text-swiggy-ink">
                        {outlet.name}
                      </h3>
                      {outlet.is_night_canteen && (
                        <span className="rounded-md bg-swiggy-ink px-1.5 py-0.5 text-[10px] font-bold text-swiggy-orange">
                          Night Canteen
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-swiggy-ink-muted mt-0.5">
                      {outlet.category} • {outlet.open_hours}
                    </p>
                    <p className="mt-1 flex items-center gap-1 text-[11px] font-medium text-swiggy-ink-muted">
                      <MapPin className="h-3 w-3 text-swiggy-orange" />
                      {outlet.location_label}
                      {outlet.supports_cross_hall_drop && (
                        <span className="ml-1.5 rounded bg-swiggy-orange-light px-1.5 py-0.5 text-[10px] font-bold text-swiggy-orange-dark">
                          Cross-Hall Drop OK
                        </span>
                      )}
                    </p>
                  </div>

                  <span className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-swiggy-green px-2 py-0.5 font-mono text-xs font-bold text-white">
                    <Star className="h-3 w-3 fill-white" />
                    {outlet.rating.toFixed(1)}
                  </span>
                </div>
              </div>

              {/* Menu Rows */}
              <div className="flex-1 divide-y divide-swiggy-border/60 p-4">
                {filteredMenu.map((item) => {
                  const qty = getItemQty(item.id);
                  return (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <VegBadge isVeg={item.is_veg} />
                          <span className="rounded bg-swiggy-cream px-1.5 py-0.5 text-[10px] font-bold text-swiggy-ink-muted border border-swiggy-border">
                            {item.tag}
                          </span>
                          <span className="font-mono text-[10px] text-swiggy-ink-muted">
                            {item.protein_g}g protein
                          </span>
                        </div>
                        <div className="mt-1 text-xs font-bold text-swiggy-ink">
                          {item.name}
                        </div>
                        <div className="mt-0.5 font-mono text-xs font-extrabold text-swiggy-ink">
                          {formatINR(item.price_inr)}
                        </div>
                      </div>

                      {qty > 0 ? (
                        <div className="flex shrink-0 items-center gap-1 rounded-xl border border-swiggy-orange bg-swiggy-orange-light px-1.5 py-1">
                          <button
                            type="button"
                            onClick={() => onUpdateCartQty(item.id, -1)}
                            className="rounded-lg p-1 text-swiggy-orange-dark hover:bg-white"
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
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() =>
                            onAddEatsItem(outlet, item, activeSlotLabel, deliveryMode)
                          }
                          className="shrink-0 rounded-xl border border-swiggy-orange/40 bg-white px-3 py-1.5 font-display text-xs font-extrabold text-swiggy-orange transition hover:bg-swiggy-orange hover:text-white"
                        >
                          + Pre-Order
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {/* Compact Instamart Add-on Strip */}
      {instamartAddons.length > 0 && (
        <div className="rounded-2xl border border-swiggy-border bg-white p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <div className="flex items-center gap-2">
              <Zap className="h-4 w-4 text-swiggy-orange" />
              <span className="font-display text-sm font-extrabold text-swiggy-ink">
                Grab a Chilled Drink or Protein Shake with Your Pre-Order
              </span>
            </div>
            <span className="rounded-full bg-swiggy-green-light px-2.5 py-0.5 font-mono text-[10px] font-bold text-swiggy-green">
              Instamart Add-On
            </span>
          </div>
          <div className="flex gap-2.5 overflow-x-auto pb-1 scrollbar-thin">
            {instamartAddons.map((addon) => (
              <button
                key={addon.id}
                type="button"
                onClick={() => onAddInstamartAddon(addon)}
                className="flex shrink-0 items-center gap-3 rounded-xl border border-swiggy-border bg-swiggy-cream/60 px-3 py-2 text-left transition hover:border-swiggy-orange hover:bg-white"
              >
                <div>
                  <div className="text-xs font-bold text-swiggy-ink">{addon.name}</div>
                  <div className="font-mono text-[11px] text-swiggy-ink-muted">
                    {formatINR(addon.price_inr)} • {addon.weight_label}
                  </div>
                </div>
                <span className="rounded-lg bg-swiggy-orange p-1.5 text-white">
                  <Plus className="h-3.5 w-3.5" />
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  CheckCircle2,
  Flame,
  Loader2,
  MapPin,
  Minus,
  PartyPopper,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Trash2,
  X,
  Zap,
} from "lucide-react";
import {
  joinExpressWave,
  placeCampusEatsOrder,
  syncSwiggyFoodCartPreview,
} from "@/lib/api";
import type {
  CampusOrder,
  CartItemInput,
  ExpressWave,
  Hall,
  InstamartAddon,
  LocalCartItem,
} from "@/lib/types";
import { formatINR } from "@/lib/utils";
import { CodSafetyBadge, ProvenanceBadge, VegBadge } from "./ProvenanceBadge";

interface CartDrawerProps {
  open: boolean;
  onClose: () => void;
  selectedHall: Hall;
  activeWave: ExpressWave | null;
  cartItems: LocalCartItem[];
  instamartItems: CartItemInput[];
  suggestedAddons: InstamartAddon[];
  onUpdateQty: (itemId: string, delta: number) => void;
  onUpdateAddonQty: (itemId: string, delta: number) => void;
  onAddAddon: (addon: InstamartAddon) => void;
  onClearCart: () => void;
  onOrderConfirmed: (result: {
    order: CampusOrder;
    updatedWave?: ExpressWave;
    feeDropTriggered?: boolean;
    previousFeeInr?: number;
    newFeeInr?: number;
  }) => void;
  onJumpToConsole: (otp: string) => void;
  mcpAuthenticated: boolean;
}

export function CartDrawer({
  open,
  onClose,
  selectedHall,
  activeWave,
  cartItems,
  instamartItems,
  suggestedAddons,
  onUpdateQty,
  onUpdateAddonQty,
  onAddAddon,
  onClearCart,
  onOrderConfirmed,
  onJumpToConsole,
  mcpAuthenticated,
}: CartDrawerProps) {
  const [studentName, setStudentName] = useState("Aarav Sharma");
  const [studentRoll, setStudentRoll] = useState("22CS10042");
  const [notes, setNotes] = useState(
    `Leave hot-box sealed at ${selectedHall.code} Campus Point`
  );
  const notesCustomizedRef = useRef(false);

  useEffect(() => {
    if (!notesCustomizedRef.current) {
      setNotes(`Leave hot-box sealed at ${selectedHall.code} Campus Point`);
    }
  }, [selectedHall.code]);
  const [submitting, setSubmitting] = useState(false);
  const [syncingMcp, setSyncingMcp] = useState(false);
  const [mcpSyncNote, setMcpSyncNote] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirmedResult, setConfirmedResult] = useState<{
    order: CampusOrder;
    feeDropTriggered?: boolean;
    previousFeeInr?: number;
    newFeeInr?: number;
    disclaimer: string;
  } | null>(null);

  useEffect(() => {
    if (!open) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setConfirmedResult(null);
        onClose();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const isExpressCart =
    cartItems.length === 0 || cartItems[0].channel === "express_wave";
  const foodSubtotal = cartItems.reduce(
    (sum, item) => sum + item.price_inr * item.quantity,
    0
  );
  const addonSubtotal = instamartItems.reduce(
    (sum, item) => sum + item.price_inr * item.quantity,
    0
  );
  const subtotal = foodSubtotal + addonSubtotal;

  const deliveryFee = isExpressCart
    ? activeWave?.current_fee_inr ?? 15
    : cartItems[0]?.delivery_mode === "cross_hall_drop"
      ? 10
      : 0;
  const soloBaselineFee = isExpressCart ? activeWave?.solo_fee_inr ?? 49 : 0;
  const feeSavings = Math.max(0, soloBaselineFee - deliveryFee);
  const grandTotal = subtotal + deliveryFee;

  // Predict fee drop if joining this wave crosses a tier!
  const willTriggerFeeDrop =
    isExpressCart && activeWave && activeWave.orders_to_next_tier === 1 && activeWave.next_tier_fee_inr !== null;

  async function handleConfirmOrder() {
    if (cartItems.length === 0) return;
    setSubmitting(true);
    setError(null);
    try {
      if (isExpressCart) {
        const waveId = cartItems[0].wave_id || activeWave?.id || "wave-dinner-730pm";
        const res = await joinExpressWave(waveId, {
          hall_id: selectedHall.id,
          student_name: studentName.trim() || "IIT KGP Student",
          student_roll: studentRoll.trim() || "22CS10042",
          items: cartItems.map((i) => ({
            item_id: i.item_id,
            name: i.name,
            quantity: i.quantity,
            price_inr: i.price_inr,
            restaurant_name: i.restaurant_name,
            is_veg: i.is_veg,
          })),
          instamart_addons: instamartItems,
          notes,
        });
        setConfirmedResult({
          order: res.order,
          feeDropTriggered: res.fee_drop_triggered,
          previousFeeInr: res.previous_fee_inr,
          newFeeInr: res.new_fee_inr,
          disclaimer: res.disclaimer,
        });
        onOrderConfirmed({
          order: res.order,
          updatedWave: res.updated_wave,
          feeDropTriggered: res.fee_drop_triggered,
          previousFeeInr: res.previous_fee_inr,
          newFeeInr: res.new_fee_inr,
        });
        onClearCart();
      } else {
        const first = cartItems[0];
        const res = await placeCampusEatsOrder({
          hall_id: selectedHall.id,
          outlet_id: first.outlet_id || "eats-tikka",
          student_name: studentName.trim() || "IIT KGP Student",
          student_roll: studentRoll.trim() || "22CS10042",
          pickup_slot: first.pickup_slot || "12:00 PM Nalanda Break",
          delivery_mode: first.delivery_mode || "skip_queue_pickup",
          items: cartItems.map((i) => ({
            item_id: i.item_id,
            name: i.name,
            quantity: i.quantity,
            price_inr: i.price_inr,
            restaurant_name: i.outlet_name,
            is_veg: i.is_veg,
          })),
          instamart_addons: instamartItems,
          notes,
        });
        setConfirmedResult({
          order: res.order,
          disclaimer: res.disclaimer,
        });
        onOrderConfirmed({ order: res.order });
        onClearCart();
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not confirm demo order.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSyncMcpPreview() {
    if (cartItems.length === 0) return;
    setSyncingMcp(true);
    setMcpSyncNote(null);
    try {
      const first = cartItems[0];
      const res = await syncSwiggyFoodCartPreview({
        action: "add",
        item_id: first.item_id,
        item_name: first.name,
        quantity: first.quantity,
        price_inr: first.price_inr,
      });
      setMcpSyncNote(
        `Swiggy Cart Ready (${res.is_live ? "LIVE SWIGGY MCP" : "MCP FALLBACK"} • ${res.latency_ms}ms) — ${res.data.safety_note}`
      );
    } catch (e) {
      setMcpSyncNote(
        e instanceof Error ? e.message : "Swiggy cart preview synced locally."
      );
    } finally {
      setSyncingMcp(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-swiggy-ink/50 backdrop-blur-[2px]"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          setConfirmedResult(null);
          onClose();
        }
      }}
    >
      <div
        className="flex h-full w-full max-w-md flex-col bg-white shadow-2xl animate-slide-in-right"
        role="dialog"
        aria-modal="true"
        aria-label="Campus Mode Cart Drawer"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-swiggy-border bg-swiggy-cream px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-swiggy-orange text-white">
              <ShoppingBag className="h-4 w-4" />
            </div>
            <div>
              <h2 className="font-display text-base font-extrabold text-swiggy-ink">
                {confirmedResult
                  ? "Campus Order Confirmed!"
                  : isExpressCart
                    ? "Campus Express Wave Cart"
                    : "Campus Eats Pre-Order Cart"}
              </h2>
              <p className="flex items-center gap-1 text-[11px] font-medium text-swiggy-ink-muted">
                <MapPin className="h-3 w-3 text-swiggy-orange" />
                {selectedHall.campus_point_name}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              setConfirmedResult(null);
              onClose();
            }}
            className="rounded-xl p-1.5 text-swiggy-ink-muted hover:bg-white hover:text-swiggy-ink"
            aria-label="Close cart drawer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 scrollbar-thin">
          {confirmedResult ? (
            <div className="space-y-4 animate-fade-up">
              {/* Success Banner */}
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-center">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-swiggy-green text-white shadow-md">
                  <CheckCircle2 className="h-6 w-6" />
                </div>
                <h3 className="mt-2.5 font-display text-lg font-extrabold text-emerald-950">
                  Simulated {confirmedResult.order.order_type === "express_wave" ? "Campus Express" : "Campus Eats"} Confirmed
                </h3>
                <p className="mt-1 text-xs text-emerald-800">
                  Committed to live prototype DB • Ready to verify at{" "}
                  <strong>{confirmedResult.order.campus_point_name}</strong>
                </p>
              </div>

              {/* Fee Drop Trigger Celebration */}
              {confirmedResult.feeDropTriggered && (
                <div className="rounded-2xl border-2 border-swiggy-orange bg-swiggy-orange-light/80 p-4">
                  <div className="flex items-center gap-2 font-display text-sm font-extrabold text-swiggy-orange-dark">
                    <PartyPopper className="h-4 w-4 text-swiggy-orange" />
                    Fee Drop Unlocked for {selectedHall.code} Hall!
                  </div>
                  <p className="mt-1 text-xs text-swiggy-ink">
                    Your order pushed the wave past the next milestone — delivery dropped from{" "}
                    <span className="line-through font-mono">
                      ₹{confirmedResult.previousFeeInr}
                    </span>{" "}
                    to{" "}
                    <span className="font-mono font-extrabold text-swiggy-green">
                      ₹{confirmedResult.newFeeInr}
                    </span>{" "}
                    for everyone in the wave!
                  </p>
                </div>
              )}

              {/* Big 4-Digit Pickup OTP */}
              <div className="rounded-2xl border-2 border-dashed border-swiggy-ink/25 bg-swiggy-cream p-5 text-center">
                <div className="text-[11px] font-bold uppercase tracking-widest text-swiggy-ink-muted">
                  Your 4-Digit Campus Point Pickup OTP
                </div>
                <div className="mt-2 font-mono text-4xl font-extrabold tracking-[0.28em] text-swiggy-ink">
                  {confirmedResult.order.pickup_otp}
                </div>
                <div className="mt-2 flex items-center justify-center gap-2 text-xs text-swiggy-ink-muted">
                  <span>Order #{confirmedResult.order.id.slice(-8)}</span>
                  <span>•</span>
                  <span className="font-semibold text-swiggy-green">
                    {confirmedResult.order.estimated_arrival_c
                      ? `Est. ${confirmedResult.order.estimated_arrival_c}°C Hot`
                      : "Fresh Pickup"}
                  </span>
                </div>
              </div>

              {/* Order Summary */}
              <div className="rounded-2xl border border-swiggy-border bg-white p-4 text-xs space-y-2">
                <div className="flex justify-between">
                  <span className="text-swiggy-ink-muted">Student</span>
                  <span className="font-semibold text-swiggy-ink">
                    {confirmedResult.order.student_name} ({confirmedResult.order.student_roll})
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-swiggy-ink-muted">Total Paid (Demo)</span>
                  <span className="font-mono font-bold text-swiggy-ink">
                    {formatINR(confirmedResult.order.total_inr)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-swiggy-ink-muted">Wave Savings</span>
                  <span className="font-mono font-bold text-swiggy-green">
                    {formatINR(confirmedResult.order.savings_inr)} saved
                  </span>
                </div>
              </div>

              {/* Jump to Campus Point Console CTA */}
              <button
                type="button"
                onClick={() => {
                  const otp = confirmedResult.order.pickup_otp;
                  setConfirmedResult(null);
                  onClose();
                  onJumpToConsole(otp);
                }}
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-swiggy-ink px-4 py-3.5 text-sm font-bold text-white shadow-md transition hover:bg-swiggy-ink/90"
              >
                <span>Open in Campus Point Console &amp; Verify OTP {confirmedResult.order.pickup_otp}</span>
                <ArrowRight className="h-4 w-4 text-swiggy-orange" />
              </button>

              <p className="rounded-xl bg-slate-50 p-3 text-[11px] text-swiggy-ink-muted text-center">
                {confirmedResult.disclaimer}
              </p>
            </div>
          ) : cartItems.length === 0 && instamartItems.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-14 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-swiggy-cream text-swiggy-orange">
                <ShoppingBag className="h-7 w-7" />
              </div>
              <h3 className="mt-4 font-display text-base font-bold text-swiggy-ink">
                Your Campus Cart is empty
              </h3>
              <p className="mt-1 max-w-xs text-xs text-swiggy-ink-muted">
                Add a Medinipur Pizza Hut / Biryani dish to the next Campus Express Wave or pre-order a Tikka / Night Canteen snack.
              </p>
              <button
                type="button"
                onClick={onClose}
                className="mt-5 rounded-xl bg-swiggy-orange px-4 py-2 text-xs font-bold text-white hover:bg-swiggy-orange-dark"
              >
                Browse Campus Express
              </button>
            </div>
          ) : cartItems.length === 0 && instamartItems.length > 0 ? (
            <div className="space-y-4">
              <div className="rounded-2xl border border-swiggy-orange/40 bg-swiggy-orange-light/60 p-4 text-xs text-swiggy-ink">
                <div className="flex items-center gap-1.5 font-display text-sm font-extrabold text-swiggy-orange-dark">
                  <Zap className="h-4 w-4 text-swiggy-orange" />
                  Instamart Add-Ons Ready — Pick a Wave or Eats Dish!
                </div>
                <p className="mt-1 text-swiggy-ink-muted leading-relaxed">
                  DoubleDash Instamart items ride along at <strong>₹0 extra delivery fee</strong> inside your Campus Express hot-box or Campus Eats order. Add any main dish to unlock checkout.
                </p>
              </div>

              <div className="rounded-2xl border border-swiggy-border bg-white p-4 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="font-display text-xs font-bold uppercase tracking-wider text-swiggy-ink-muted">
                    Selected Instamart Add-Ons ({instamartItems.reduce((s, i) => s + i.quantity, 0)})
                  </span>
                  <button
                    type="button"
                    onClick={onClearCart}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-swiggy-ink-muted hover:text-red-600"
                  >
                    <Trash2 className="h-3 w-3" />
                    Clear
                  </button>
                </div>

                {instamartItems.map((addon) => (
                  <div
                    key={addon.item_id}
                    className="flex items-center justify-between border-t border-swiggy-border/60 pt-2.5 text-xs"
                  >
                    <div className="min-w-0 pr-2">
                      <div className="font-bold text-swiggy-ink">{addon.name}</div>
                      <div className="font-mono text-[11px] text-swiggy-ink-muted">
                        {formatINR(addon.price_inr * addon.quantity)} • ₹0 extra fee
                      </div>
                    </div>
                    <div className="flex items-center gap-1 rounded-lg border border-swiggy-border bg-swiggy-cream px-1 py-0.5">
                      <button
                        type="button"
                        onClick={() => onUpdateAddonQty(addon.item_id, -1)}
                        className="p-1 text-swiggy-ink hover:text-swiggy-orange"
                      >
                        <Minus className="h-3 w-3" />
                      </button>
                      <span className="w-4 text-center font-mono text-xs font-bold">
                        {addon.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => onUpdateAddonQty(addon.item_id, 1)}
                        className="p-1 text-swiggy-orange"
                      >
                        <Plus className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                ))}

                <div className="flex justify-between border-t border-swiggy-border pt-2.5 text-xs font-extrabold text-swiggy-ink">
                  <span>Add-ons Subtotal</span>
                  <span className="font-mono">{formatINR(addonSubtotal)}</span>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="w-full rounded-2xl bg-swiggy-orange py-3 font-display text-xs font-extrabold text-white shadow-orange-glow hover:bg-swiggy-orange-dark"
              >
                + Add a Campus Express Wave or Eats Dish
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Fee Drop Teaser if 1 order away */}
              {willTriggerFeeDrop && activeWave && (
                <div className="flex items-start gap-2.5 rounded-2xl border border-swiggy-orange/40 bg-swiggy-orange-light/70 p-3">
                  <Flame className="mt-0.5 h-4 w-4 shrink-0 text-swiggy-orange" />
                  <div className="text-xs text-swiggy-ink">
                    <span className="font-bold text-swiggy-orange-dark">
                      You trigger the next Fee Drop!
                    </span>{" "}
                    Confirming makes you order #{activeWave.orders_joined + 1}, dropping delivery from{" "}
                    <strong>₹{activeWave.current_fee_inr} → ₹{activeWave.next_tier_fee_inr}</strong> for all of {selectedHall.code} Hall!
                  </div>
                </div>
              )}

              {/* Food Items */}
              <div className="rounded-2xl border border-swiggy-border bg-white p-3.5">
                <div className="mb-2.5 flex items-center justify-between">
                  <span className="font-display text-xs font-bold uppercase tracking-wider text-swiggy-ink-muted">
                    {isExpressCart
                      ? cartItems[0].wave_name || activeWave?.name || "Express Wave"
                      : cartItems[0].outlet_name || "Campus Eats"}
                  </span>
                  <button
                    type="button"
                    onClick={onClearCart}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-swiggy-ink-muted hover:text-red-600"
                  >
                    <Trash2 className="h-3 w-3" />
                    Clear
                  </button>
                </div>

                <div className="divide-y divide-swiggy-border/70">
                  {cartItems.map((item) => (
                    <div
                      key={item.item_id}
                      className="flex items-center justify-between gap-2 py-2.5 first:pt-0 last:pb-0"
                    >
                      <div className="flex min-w-0 items-start gap-2">
                        <div className="mt-0.5">
                          <VegBadge isVeg={item.is_veg} />
                        </div>
                        <div className="min-w-0">
                          <div className="truncate text-xs font-bold text-swiggy-ink">
                            {item.name}
                          </div>
                          {item.restaurant_name && (
                            <div className="truncate text-[11px] text-swiggy-ink-muted">
                              {item.restaurant_name}
                            </div>
                          )}
                          <div className="font-mono text-xs font-semibold text-swiggy-ink mt-0.5">
                            {formatINR(item.price_inr * item.quantity)}
                          </div>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-1.5 rounded-lg border border-swiggy-border bg-swiggy-cream px-1 py-0.5">
                        <button
                          type="button"
                          onClick={() => onUpdateQty(item.item_id, -1)}
                          className="rounded p-1 text-swiggy-ink hover:bg-white"
                          aria-label={`Remove one ${item.name}`}
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="w-5 text-center font-mono text-xs font-bold">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => onUpdateQty(item.item_id, 1)}
                          className="rounded p-1 text-swiggy-orange hover:bg-white"
                          aria-label={`Add one ${item.name}`}
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* DoubleDash Instamart Zero-Fee Add-ons inside Cart */}
              <div className="rounded-2xl border border-swiggy-orange/25 bg-gradient-to-br from-swiggy-orange-light/50 to-white p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <Zap className="h-3.5 w-3.5 text-swiggy-orange" />
                    <span className="font-display text-xs font-extrabold text-swiggy-ink">
                      Swiggy Instamart Same-Wave Add-On
                    </span>
                  </div>
                  <span className="rounded-full bg-swiggy-green-light px-2 py-0.5 font-mono text-[10px] font-bold text-swiggy-green">
                    ₹0 EXTRA FEE
                  </span>
                </div>

                {instamartItems.length > 0 && (
                  <div className="mt-2.5 space-y-2 border-b border-swiggy-border/60 pb-2.5">
                    {instamartItems.map((addon) => (
                      <div
                        key={addon.item_id}
                        className="flex items-center justify-between text-xs"
                      >
                        <div className="min-w-0 pr-2">
                          <span className="font-semibold text-swiggy-ink">
                            {addon.name}
                          </span>{" "}
                          <span className="font-mono text-swiggy-ink-muted">
                            ({formatINR(addon.price_inr * addon.quantity)})
                          </span>
                        </div>
                        <div className="flex items-center gap-1 rounded-lg border border-swiggy-border bg-white px-1 py-0.5">
                          <button
                            type="button"
                            onClick={() => onUpdateAddonQty(addon.item_id, -1)}
                            className="p-0.5 text-swiggy-ink hover:text-swiggy-orange"
                          >
                            <Minus className="h-3 w-3" />
                          </button>
                          <span className="w-4 text-center font-mono text-[11px] font-bold">
                            {addon.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => onUpdateAddonQty(addon.item_id, 1)}
                            className="p-0.5 text-swiggy-orange"
                          >
                            <Plus className="h-3 w-3" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                <div className="mt-2.5 flex gap-2 overflow-x-auto pb-1 scrollbar-thin">
                  {suggestedAddons.slice(0, 4).map((addon) => (
                    <button
                      key={addon.id}
                      type="button"
                      onClick={() => onAddAddon(addon)}
                      className="flex shrink-0 items-center gap-1.5 rounded-xl border border-swiggy-border bg-white px-2.5 py-1.5 text-left text-[11px] transition hover:border-swiggy-orange"
                    >
                      <div>
                        <div className="font-semibold text-swiggy-ink max-w-[125px] truncate">
                          {addon.name}
                        </div>
                        <div className="font-mono text-[10px] text-swiggy-ink-muted">
                          {formatINR(addon.price_inr)} • {addon.weight_label}
                        </div>
                      </div>
                      <span className="rounded-md bg-swiggy-orange-light p-1 text-swiggy-orange">
                        <Plus className="h-3 w-3" />
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Student Details */}
              <div className="rounded-2xl border border-swiggy-border bg-swiggy-cream/40 p-3.5 space-y-2.5">
                <div className="text-[11px] font-bold uppercase tracking-wider text-swiggy-ink-muted">
                  Student Pickup Identity (4-Digit OTP Issued)
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[10px] font-semibold text-swiggy-ink-muted mb-1">
                      Student Name
                    </label>
                    <input
                      type="text"
                      value={studentName}
                      onChange={(e) => setStudentName(e.target.value)}
                      className="w-full rounded-xl border border-swiggy-border bg-white px-2.5 py-1.5 text-xs font-medium text-swiggy-ink focus:border-swiggy-orange focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold text-swiggy-ink-muted mb-1">
                      IIT KGP Roll No.
                    </label>
                    <input
                      type="text"
                      value={studentRoll}
                      onChange={(e) => setStudentRoll(e.target.value)}
                      className="w-full rounded-xl border border-swiggy-border bg-white px-2.5 py-1.5 font-mono text-xs font-medium text-swiggy-ink focus:border-swiggy-orange focus:outline-none"
                    />
                  </div>
                </div>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => {
                    notesCustomizedRef.current = true;
                    setNotes(e.target.value);
                  }}
                  placeholder={`Leave hot-box sealed at ${selectedHall.code} Campus Point`}
                  className="w-full rounded-xl border border-swiggy-border bg-white px-2.5 py-1.5 text-xs text-swiggy-ink focus:border-swiggy-orange focus:outline-none"
                />
              </div>

              {/* Bill Summary */}
              <div className="rounded-2xl border border-swiggy-border bg-white p-4 space-y-2 text-xs">
                <div className="flex justify-between text-swiggy-ink-muted">
                  <span>Item Subtotal</span>
                  <span className="font-mono font-semibold text-swiggy-ink">
                    {formatINR(subtotal)}
                  </span>
                </div>
                <div className="flex justify-between text-swiggy-ink-muted">
                  <span>
                    {isExpressCart ? "Campus Express Wave Fee" : "Campus Eats Pickup Fee"}
                  </span>
                  <span className="font-mono font-semibold">
                    {soloBaselineFee > deliveryFee && (
                      <span className="mr-1.5 text-swiggy-ink-muted line-through">
                        {formatINR(soloBaselineFee)}
                      </span>
                    )}
                    <span className="text-swiggy-green font-bold">
                      {deliveryFee === 0 ? "FREE (₹0)" : formatINR(deliveryFee)}
                    </span>
                  </span>
                </div>
                {feeSavings > 0 && (
                  <div className="flex items-center justify-between rounded-xl bg-swiggy-green-light px-2.5 py-1.5 text-[11px] font-bold text-swiggy-green">
                    <span className="flex items-center gap-1">
                      <Sparkles className="h-3.5 w-3.5" />
                      Wave-Fill Fee Savings vs Solo
                    </span>
                    <span className="font-mono">-{formatINR(feeSavings)}</span>
                  </div>
                )}
                <div className="flex justify-between border-t border-swiggy-border pt-2.5 text-sm font-extrabold text-swiggy-ink">
                  <span>Demo Total</span>
                  <span className="font-mono">{formatINR(grandTotal)}</span>
                </div>
              </div>

              {mcpSyncNote && (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-[11px] text-emerald-900">
                  {mcpSyncNote}
                </div>
              )}

              {error && (
                <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">
                  {error}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer CTA */}
        {!confirmedResult && cartItems.length > 0 && (
          <div className="border-t border-swiggy-border bg-swiggy-cream/80 p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <CodSafetyBadge />
              <ProvenanceBadge source="campus_mode_sim" compact />
            </div>

            <button
              type="button"
              onClick={handleConfirmOrder}
              disabled={submitting}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-swiggy-orange px-4 py-3.5 font-display text-sm font-extrabold text-white shadow-orange-glow transition hover:bg-swiggy-orange-dark disabled:opacity-60"
            >
              {submitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <ShieldCheck className="h-4 w-4" />
              )}
              <span>
                {isExpressCart
                  ? "Confirm Campus Express Wave (Demo — No Real COD Order)"
                  : "Confirm Campus Eats Pre-Order (Demo — No Real COD)"}
              </span>
            </button>

            {mcpAuthenticated && (
              <button
                type="button"
                onClick={handleSyncMcpPreview}
                disabled={syncingMcp}
                className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-emerald-500/40 bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-800 hover:bg-emerald-100"
              >
                {syncingMcp && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                Sync Preview to Live Swiggy Food Cart (Stops Before Checkout)
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

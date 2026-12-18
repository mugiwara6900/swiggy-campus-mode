"use client";

import React, { useState, useRef, useEffect } from "react";
import {
  ChevronDown,
  Clock,
  Flame,
  MapPin,
  Moon,
  PlugZap,
  RotateCcw,
  ShoppingBag,
  Sparkles,
  Store,
  Sun,
  Sunset,
  BarChart3,
  Utensils,
  WifiOff,
  CheckCircle2,
} from "lucide-react";
import type { AppTab, Hall, SwiggyAuthStatusResponse, TimeSlot } from "@/lib/types";
import { cn } from "@/lib/utils";
import { SwiggyMark } from "./ProvenanceBadge";

interface TopCommandShellProps {
  halls: Hall[];
  selectedHall: Hall;
  onSelectHall: (hallId: string) => void;
  timeSlot: TimeSlot;
  onSelectTimeSlot: (slot: TimeSlot) => void;
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  authStatus: SwiggyAuthStatusResponse;
  onOpenAuthModal: () => void;
  cartCount: number;
  cartSubtotal: number;
  onOpenCart: () => void;
  backendOffline: boolean;
  pendingConsoleOrders: number;
  onResetDemo: () => void;
  resettingDemo?: boolean;
}

const TIME_SLOTS: Array<{
  id: TimeSlot;
  label: string;
  shortLabel: string;
  sub: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    id: "day",
    label: "12:15 PM Class Break",
    shortLabel: "12:15 PM Break",
    sub: "Daytime Hubs",
    icon: Sun,
  },
  {
    id: "evening",
    label: "7:10 PM Dinner Wave",
    shortLabel: "7:10 PM Dinner",
    sub: "Medinipur Wave",
    icon: Sunset,
  },
  {
    id: "night",
    label: "11:30 PM Late Night",
    shortLabel: "11:30 PM Night",
    sub: "Hall Canteens",
    icon: Moon,
  },
];

const NAV_TABS: Array<{
  id: AppTab;
  label: string;
  badge?: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: "express", label: "Campus Express", badge: "Hero", icon: Flame },
  { id: "eats", label: "Campus Eats", icon: Utensils },
  { id: "concierge", label: "AI Concierge (MCP)", icon: Sparkles },
  { id: "console", label: "Campus Point Console", icon: Store },
  { id: "ops", label: "Swiggy Ops", icon: BarChart3 },
];

export function TopCommandShell({
  halls,
  selectedHall,
  onSelectHall,
  timeSlot,
  onSelectTimeSlot,
  activeTab,
  onSelectTab,
  authStatus,
  onOpenAuthModal,
  cartCount,
  cartSubtotal,
  onOpenCart,
  backendOffline,
  pendingConsoleOrders,
  onResetDemo,
  resettingDemo = false,
}: TopCommandShellProps) {
  const [hallMenuOpen, setHallMenuOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setHallMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <header className="sticky top-0 z-40 border-b border-swiggy-border bg-white/95 backdrop-blur-md">
      {/* Upper Command Row (Compact ≤124px on 390px mobile, crisp single-row on desktop) */}
      <div className="mx-auto max-w-[1400px] px-3 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-1.5 py-1.5 sm:gap-2 sm:py-2 lg:flex-nowrap">
          {/* Left: Brand Lockup + Hall Selector */}
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
            <button
              type="button"
              onClick={() => onSelectTab("express")}
              className="group flex shrink-0 items-center gap-1.5 sm:gap-2 text-left"
            >
              <SwiggyMark className="h-7 w-7 sm:h-8 sm:w-8 shrink-0 shadow-sm transition-transform group-hover:scale-105" />
              <div className="whitespace-nowrap">
                <div className="flex items-center gap-1 sm:gap-1.5">
                  <span className="font-display text-sm sm:text-base font-extrabold tracking-tight text-swiggy-ink xl:text-lg">
                    Swiggy
                  </span>
                  <span className="rounded-md bg-swiggy-orange-light px-1.5 py-0.5 font-display text-[9px] sm:text-[10px] font-extrabold uppercase tracking-wide text-swiggy-orange-dark border border-swiggy-orange/20 xl:text-[11px]">
                    Campus
                    <span className="hidden sm:inline"> Mode</span>
                  </span>
                </div>
                <p className="hidden sm:block text-[10px] font-medium text-swiggy-ink-muted leading-none mt-0.5">
                  Powered by Swiggy MCP
                  <span className="hidden 2xl:inline"> • Sarvottam Munchies</span>
                </p>
              </div>
            </button>

            <div className="hidden h-6 w-px bg-swiggy-border xl:block" />

            {/* Hall Selector Dropdown */}
            <div className="relative" ref={dropdownRef}>
              <button
                type="button"
                onClick={() => setHallMenuOpen((o) => !o)}
                className="flex items-center gap-1 sm:gap-1.5 rounded-xl border border-swiggy-border bg-swiggy-cream/70 px-2 py-1 sm:px-2.5 sm:py-1.5 text-left transition-colors hover:border-swiggy-orange/40 hover:bg-swiggy-orange-light/40"
              >
                <MapPin className="h-3.5 w-3.5 shrink-0 text-swiggy-orange" />
                <div className="leading-tight whitespace-nowrap">
                  <div className="flex items-center gap-1 text-[11px] sm:text-xs font-bold text-swiggy-ink">
                    <span className="hidden sm:inline">IIT KGP</span>
                    <span className="hidden sm:inline text-swiggy-ink-muted">•</span>
                    <span className="text-swiggy-orange-dark">{selectedHall.code}</span>
                    <span className="hidden sm:inline text-swiggy-orange-dark">Hall</span>
                  </div>
                  <div className="hidden max-w-[165px] truncate text-[10px] text-swiggy-ink-muted 2xl:block">
                    {selectedHall.campus_point_name}
                  </div>
                </div>
                <ChevronDown
                  className={cn(
                    "h-3 w-3 sm:h-3.5 sm:w-3.5 text-swiggy-ink-muted transition-transform",
                    hallMenuOpen && "rotate-180"
                  )}
                />
              </button>

              {hallMenuOpen && (
                <div className="absolute left-0 mt-2 w-80 overflow-hidden rounded-2xl border border-swiggy-border bg-white shadow-xl z-50 animate-fade-up">
                  <div className="border-b border-swiggy-border bg-swiggy-cream px-3.5 py-2.5">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-swiggy-ink-muted">
                      Select IIT Kharagpur Hall & Campus Point
                    </div>
                    <div className="text-xs text-swiggy-ink-muted mt-0.5">
                      Locks 1-stop hot-box drop hub & 4-digit OTP counter
                    </div>
                  </div>
                  <div className="max-h-72 overflow-y-auto p-1.5 scrollbar-thin">
                    {halls.map((h) => {
                      const active = h.id === selectedHall.id;
                      return (
                        <button
                          key={h.id}
                          type="button"
                          onClick={() => {
                            onSelectHall(h.id);
                            setHallMenuOpen(false);
                          }}
                          className={cn(
                            "flex w-full items-center justify-between rounded-xl px-3 py-2 text-left transition-colors",
                            active
                              ? "bg-swiggy-orange-light/80 text-swiggy-ink"
                              : "hover:bg-swiggy-cream text-swiggy-ink"
                          )}
                        >
                          <div className="min-w-0 pr-2">
                            <div className="flex items-center gap-1.5">
                              <span className="font-display text-xs font-bold">
                                {h.code} Hall
                              </span>
                              <span className="text-[11px] text-swiggy-ink-muted truncate">
                                — {h.name}
                              </span>
                            </div>
                            <div className="truncate text-[11px] text-swiggy-ink-muted">
                              Hub: {h.campus_point_name}
                            </div>
                          </div>
                          <div className="shrink-0 text-right">
                            {active ? (
                              <CheckCircle2 className="h-4 w-4 text-swiggy-orange" />
                            ) : (
                              <span className="font-mono text-[10px] text-swiggy-ink-muted">
                                {h.active_students} std
                              </span>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Center: Time-of-Day Demo Switcher */}
          <div className="order-3 flex w-full shrink-0 items-center justify-center lg:order-2 lg:w-auto">
            <div
              className="inline-flex items-center rounded-xl border border-swiggy-border bg-swiggy-cream p-0.5 xl:p-1"
              role="group"
              aria-label="Time-of-day demo switcher"
            >
              <span className="hidden items-center gap-1 px-2 text-[10px] font-bold uppercase tracking-wider text-swiggy-ink-muted 2xl:inline-flex">
                <Clock className="h-3 w-3 text-swiggy-orange" />
                Demo Clock
              </span>
              {TIME_SLOTS.map((slot) => {
                const Icon = slot.icon;
                const active = timeSlot === slot.id;
                return (
                  <button
                    key={slot.id}
                    type="button"
                    onClick={() => onSelectTimeSlot(slot.id)}
                    className={cn(
                      "flex items-center gap-1 whitespace-nowrap rounded-lg px-2 py-1 sm:py-1.5 text-[10px] sm:text-[11px] font-semibold transition-all xl:px-2.5 xl:text-xs",
                      active
                        ? "bg-swiggy-ink text-white shadow-sm"
                        : "text-swiggy-ink-muted hover:bg-white/80 hover:text-swiggy-ink"
                    )}
                  >
                    <Icon
                      className={cn(
                        "h-3 w-3 sm:h-3.5 sm:w-3.5 shrink-0",
                        active ? "text-swiggy-orange" : "text-swiggy-ink-muted"
                      )}
                    />
                    <span className="hidden 2xl:inline">{slot.label}</span>
                    <span className="2xl:hidden">{slot.shortLabel}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right: Swiggy MCP Status Pill + Cart Drawer */}
          <div className="order-2 flex shrink-0 items-center gap-1.5 lg:order-3 xl:gap-2">
            {backendOffline && (
              <span
                title="FastAPI backend not reachable — running interactive offline simulator"
                className="hidden items-center gap-1 whitespace-nowrap rounded-full border border-amber-300 bg-amber-50 px-2 py-1 font-mono text-[10px] font-semibold text-amber-800 2xl:inline-flex"
              >
                <WifiOff className="h-3 w-3" />
                OFFLINE SIM
              </span>
            )}

            <button
              type="button"
              onClick={onOpenAuthModal}
              className={cn(
                "flex items-center gap-1 sm:gap-1.5 whitespace-nowrap rounded-full border px-2 py-1 sm:px-2.5 sm:py-1.5 text-[11px] sm:text-xs font-bold transition-all xl:px-3",
                authStatus.authenticated
                  ? "border-emerald-500/40 bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
                  : "border-swiggy-orange/40 bg-swiggy-orange-light/70 text-swiggy-orange-dark hover:bg-swiggy-orange-light"
              )}
            >
              {authStatus.authenticated ? (
                <>
                  <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse-dot" />
                  <span className="hidden sm:inline">Swiggy MCP Live</span>
                  <span className="sm:hidden">MCP Live</span>
                </>
              ) : (
                <>
                  <PlugZap className="h-3.5 w-3.5 shrink-0 text-swiggy-orange" />
                  <span className="hidden 2xl:inline">Connect Swiggy MCP (Live OAuth)</span>
                  <span className="hidden sm:inline 2xl:hidden">Connect Swiggy MCP</span>
                  <span className="sm:hidden">MCP</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onResetDemo}
              disabled={resettingDemo}
              title="Reset demo state (restores 8 PM wave to 9/15, 10:30 PM wave to 4/15 & clean OTPs)"
              aria-label="Reset Demo"
              className="inline-flex items-center gap-1 whitespace-nowrap rounded-xl border border-swiggy-border bg-white px-2 py-1 sm:px-2.5 sm:py-1.5 text-xs font-bold text-swiggy-ink-muted transition-colors hover:border-swiggy-orange/50 hover:bg-swiggy-cream hover:text-swiggy-ink disabled:opacity-50"
            >
              <RotateCcw className={cn("h-3.5 w-3.5 shrink-0", resettingDemo && "animate-spin text-swiggy-orange")} />
              <span className="hidden xl:inline">Reset</span>
            </button>

            <button
              type="button"
              onClick={onOpenCart}
              className={cn(
                "relative flex items-center gap-1 sm:gap-1.5 whitespace-nowrap rounded-xl px-2 py-1 sm:px-3 sm:py-1.5 text-xs font-bold transition-all",
                cartCount > 0
                  ? "bg-swiggy-orange text-white shadow-orange-glow hover:bg-swiggy-orange-dark"
                  : "border border-swiggy-border bg-white text-swiggy-ink hover:border-swiggy-ink/30"
              )}
            >
              <ShoppingBag className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
              <span className="hidden sm:inline">Cart</span>
              {cartCount > 0 && (
                <span className="flex items-center gap-1 rounded-md bg-white/20 px-1.5 py-0.5 font-mono text-[10px] sm:text-[11px] font-bold">
                  {cartCount} • ₹{cartSubtotal}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Lower Tab Navigation */}
        <nav
          aria-label="Primary Campus Mode navigation"
          className="-mb-px flex items-center gap-1 overflow-x-auto pt-0.5 scrollbar-thin"
        >
          {NAV_TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onSelectTab(tab.id)}
                className={cn(
                  "group relative flex shrink-0 items-center gap-1.5 sm:gap-2 border-b-2 px-2.5 py-1.5 sm:px-3.5 sm:py-2.5 text-xs sm:text-[13px] font-bold transition-colors",
                  active
                    ? "border-swiggy-orange text-swiggy-orange-dark"
                    : "border-transparent text-swiggy-ink-muted hover:border-swiggy-border hover:text-swiggy-ink"
                )}
              >
                <Icon
                  className={cn(
                    "h-4 w-4",
                    active
                      ? "text-swiggy-orange"
                      : "text-swiggy-ink-muted group-hover:text-swiggy-ink"
                  )}
                />
                <span>{tab.label}</span>
                {tab.id === "express" && (
                  <span
                    className={cn(
                      "rounded-full px-1.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wide",
                      active
                        ? "bg-swiggy-orange text-white"
                        : "bg-swiggy-orange-light text-swiggy-orange-dark"
                    )}
                  >
                    Hot Waves
                  </span>
                )}
                {tab.id === "console" && pendingConsoleOrders > 0 && (
                  <span className="rounded-full bg-swiggy-ink px-1.5 py-0.5 font-mono text-[10px] font-bold text-white">
                    {pendingConsoleOrders}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>
    </header>
  );
}

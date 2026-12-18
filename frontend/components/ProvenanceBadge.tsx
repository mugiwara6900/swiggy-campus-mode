"use client";

import React from "react";
import { ShieldCheck, Sparkles, Radio } from "lucide-react";
import type { DataSource } from "@/lib/types";
import { cn } from "@/lib/utils";

export function SwiggyMark({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="Swiggy Campus Mode"
    >
      <rect width="40" height="40" rx="11" fill="#FC8019" />
      <path
        d="M20 7.5C14.2 7.5 9.5 12.1 9.5 17.8C9.5 24.4 17.5 31.1 19.3 32.5C19.7 32.8 20.3 32.8 20.7 32.5C22.5 31.1 30.5 24.4 30.5 17.8C30.5 12.1 25.8 7.5 20 7.5Z"
        fill="#FFFFFF"
      />
      <path
        d="M20.2 13.3C17.9 13.3 16.4 14.5 16.4 16.2C16.4 17.9 17.7 18.7 20.1 19.3C22.4 19.8 23.4 20.4 23.4 21.6C23.4 22.9 22.1 23.8 20.2 23.8C18.5 23.8 17.2 23.1 16.4 22.1"
        stroke="#FC8019"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function ProvenanceBadge({
  source,
  compact = false,
  className,
}: {
  source: DataSource;
  compact?: boolean;
  className?: string;
}) {
  if (source === "live_swiggy_mcp") {
    return (
      <span
        className={cn(
          "inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 font-mono font-semibold tracking-tight text-emerald-700",
          compact ? "px-2 py-0.5 text-[10px]" : "px-2.5 py-0.5 text-[11px]",
          className
        )}
      >
        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse-dot" />
        LIVE SWIGGY MCP
      </span>
    );
  }

  if (source === "campus_fallback") {
    return (
      <span
        className={cn(
          "inline-flex items-center gap-1 rounded-full border border-slate-300/80 bg-slate-100 font-mono font-semibold tracking-tight text-slate-600",
          compact ? "px-2 py-0.5 text-[10px]" : "px-2.5 py-0.5 text-[11px]",
          className
        )}
      >
        <Radio className="h-3 w-3 text-slate-500" />
        MCP FALLBACK
      </span>
    );
  }

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border border-amber-400/40 bg-amber-50 font-mono font-semibold tracking-tight text-amber-800",
        compact ? "px-2 py-0.5 text-[10px]" : "px-2.5 py-0.5 text-[11px]",
        className
      )}
    >
      <Sparkles className="h-3 w-3 text-amber-500" />
      CAMPUS MODE SIM
    </span>
  );
}

export function VegBadge({ isVeg }: { isVeg?: boolean }) {
  const veg = isVeg !== false;
  return (
    <span
      title={veg ? "Pure Veg" : "Non-Veg"}
      className={cn(
        "inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-[4px] border bg-white",
        veg ? "border-swiggy-green" : "border-red-600"
      )}
    >
      {veg ? (
        <span className="h-2 w-2 rounded-full bg-swiggy-green" />
      ) : (
        <span className="h-0 w-0 border-x-[4px] border-b-[7px] border-x-transparent border-b-red-600" />
      )}
    </span>
  );
}

export function CodSafetyBadge({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-800",
        className
      )}
    >
      <ShieldCheck className="h-3.5 w-3.5 text-swiggy-green" />
      No Real COD Order • Demo Safeguard Active
    </span>
  );
}

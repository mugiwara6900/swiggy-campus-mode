"use client";

import React, { useState } from "react";
import {
  CheckCircle2,
  Clock,
  Flame,
  ShieldCheck,
  Snowflake,
  Thermometer,
  Truck,
} from "lucide-react";
import type { ExpressWave, ThermalPoint } from "@/lib/types";
import { cn, formatINR } from "@/lib/utils";

interface ThermalCurveCardProps {
  wave: ExpressWave;
}

export function ThermalCurveCard({ wave }: ThermalCurveCardProps) {
  const { thermal, timeline } = wave;
  const curve: ThermalPoint[] =
    thermal.curve && thermal.curve.length >= 2
      ? thermal.curve
      : [
          { minute: 0, express_c: 82, solo_c: 82 },
          { minute: 10, express_c: 72, solo_c: 70 },
          { minute: 18, express_c: thermal.express_arrival_c, solo_c: 62 },
          { minute: 30, express_c: thermal.express_arrival_c, solo_c: 54 },
          { minute: 45, express_c: thermal.express_arrival_c, solo_c: 46 },
          { minute: 55, express_c: thermal.express_arrival_c, solo_c: thermal.solo_arrival_c },
        ];

  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  // SVG chart dimensions
  const width = 560;
  const height = 210;
  const padL = 44;
  const padR = 26;
  const padT = 20;
  const padB = 34;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  const maxMin = Math.max(55, ...curve.map((p) => p.minute));
  const minTemp = 34;
  const maxTemp = 88;

  const xScale = (m: number) => padL + (m / maxMin) * plotW;
  const yScale = (c: number) =>
    padT + plotH - ((Math.max(minTemp, Math.min(maxTemp, c)) - minTemp) / (maxTemp - minTemp)) * plotH;

  const y60 = yScale(60);

  // Express curve terminates cleanly at express_post_cook_mins (delivered hot!)
  const expressPoints = curve.filter((p) => p.minute < thermal.express_post_cook_mins);
  const expressArrivalX = xScale(thermal.express_post_cook_mins);
  const expressArrivalY = yScale(thermal.express_arrival_c);

  const expressPathPts = [
    ...expressPoints.map((p) => `${xScale(p.minute).toFixed(1)},${yScale(p.express_c).toFixed(1)}`),
    `${expressArrivalX.toFixed(1)},${expressArrivalY.toFixed(1)}`,
  ];
  const expressPath = `M ${expressPathPts.join(" L ")}`;

  const soloPath = `M ${curve
    .map((p) => `${xScale(p.minute).toFixed(1)},${yScale(p.solo_c).toFixed(1)}`)
    .join(" L ")}`;

  const soloArrivalX = xScale(Math.min(maxMin, thermal.solo_transit_mins));
  const soloArrivalY = yScale(thermal.solo_arrival_c);
  // Pin green Express callout cleanly in top open quadrant (y=24..48) so it NEVER collides with 60°C badge (y=83..98)
  const expressBadgeX = Math.min(Math.max(padL + 92, expressArrivalX - 16), width - 156);
  const expressBadgeY = padT + 4;
  const soloBadgeX = Math.max(padL + 10, soloArrivalX - 134);
  const soloBadgeY = Math.max(y60 + 8, Math.min(padT + plotH - 42, soloArrivalY - 30));

  const worstStop1C = Number(
    (
      thermal.ambient_c +
      (thermal.cook_finish_c - thermal.ambient_c) *
        Math.exp(-0.0115 * (thermal.express_post_cook_mins + 3))
    ).toFixed(1)
  );
  const worst2StopC = Number(
    (
      thermal.ambient_c +
      (thermal.cook_finish_c - thermal.ambient_c) *
        Math.exp(-0.0115 * (thermal.express_post_cook_mins + 6))
    ).toFixed(1)
  );

  const hoveredPoint = hoverIdx !== null ? curve[hoverIdx] : null;

  return (
    <div className="overflow-hidden rounded-3xl border border-swiggy-border bg-white shadow-card">
      {/* Top Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-swiggy-border bg-swiggy-cream/60 px-5 py-3.5">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-swiggy-orange-light text-swiggy-orange">
            <Thermometer className="h-4 w-4" />
          </div>
          <div>
            <h3 className="font-display text-sm font-extrabold text-swiggy-ink">
              Cook-to-Depart Sync &amp; 60°C Thermal Arrival Physics
            </h3>
            <p className="text-[11px] text-swiggy-ink-muted">
              Newton&apos;s cooling curve: Vented Insulated Hot-Box ({wave.hot_box_id}) vs. Standard Solo Transit
            </p>
          </div>
        </div>

        <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-300 bg-swiggy-green-light px-3 py-1 text-xs font-bold text-swiggy-green">
          <ShieldCheck className="h-3.5 w-3.5" />
          {thermal.guarantee_badge || "Hot-Arrival Guarantee ≥62°C"}
        </span>
      </div>

      {/* Main Content: Curve + Comparison */}
      <div className="grid grid-cols-1 gap-5 p-5 lg:grid-cols-12">
        {/* SVG Chart */}
        <div className="lg:col-span-7">
          <div className="relative rounded-2xl border border-swiggy-border bg-[#FCFBF9] p-3">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2 px-1">
              <div className="flex items-center gap-4 text-[11px] font-semibold">
                <span className="flex items-center gap-1.5 text-swiggy-green">
                  <span className="h-2.5 w-2.5 rounded-full bg-swiggy-green" />
                  Campus Express ({thermal.express_arrival_c.toFixed(1)}°C at {thermal.express_post_cook_mins}m)
                </span>
                <span className="flex items-center gap-1.5 text-swiggy-cold">
                  <span className="h-2.5 w-2.5 rounded-full bg-swiggy-cold" />
                  Solo Order ({thermal.solo_arrival_c.toFixed(1)}°C at {thermal.solo_transit_mins}m)
                </span>
              </div>
              {hoveredPoint && (
                <div className="rounded-lg bg-swiggy-ink px-2 py-0.5 font-mono text-[10px] font-semibold text-white">
                  t={hoveredPoint.minute}m • Express {hoveredPoint.express_c}°C vs Solo {hoveredPoint.solo_c}°C
                </div>
              )}
            </div>

            <svg
              viewBox={`0 0 ${width} ${height}`}
              className="w-full h-auto select-none"
              role="img"
              aria-label="Thermal decay chart comparing Campus Express hot-box arrival against solo cold delivery"
              onMouseLeave={() => setHoverIdx(null)}
            >
              <defs>
                <linearGradient id="coldZoneGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#3B82F6" stopOpacity="0.12" />
                  <stop offset="100%" stopColor="#3B82F6" stopOpacity="0.03" />
                </linearGradient>
                <linearGradient id="expressLineGrad" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#FC8019" />
                  <stop offset="100%" stopColor="#1BA672" />
                </linearGradient>
              </defs>

              {/* Shaded <60°C Soggy / Lukewarm Zone */}
              <rect
                x={padL}
                y={y60}
                width={plotW}
                height={padT + plotH - y60}
                fill="url(#coldZoneGrad)"
              />
              <text
                x={padL + plotW - 6}
                y={padT + plotH - 8}
                textAnchor="end"
                className="fill-blue-600/70 font-sans text-[10px] font-semibold"
              >
                Lukewarm / Soggy Zone (&lt;60°C FSSAI Threshold)
              </text>

              {/* Horizontal Grid Lines */}
              {[40, 50, 60, 70, 80].map((temp) => {
                const y = yScale(temp);
                const isThreshold = temp === 60;
                return (
                  <g key={temp}>
                    <line
                      x1={padL}
                      y1={y}
                      x2={padL + plotW}
                      y2={y}
                      stroke={isThreshold ? "#F59E0B" : "#E5E0DA"}
                      strokeWidth={isThreshold ? 1.6 : 1}
                      strokeDasharray={isThreshold ? "5 4" : "2 3"}
                    />
                    <text
                      x={padL - 8}
                      y={y + 3.5}
                      textAnchor="end"
                      className={cn(
                        "font-mono text-[10px]",
                        isThreshold ? "fill-amber-600 font-bold" : "fill-slate-400"
                      )}
                    >
                      {temp}°C
                    </text>
                  </g>
                );
              })}

              {/* 60°C Threshold label — right-aligned over clear space (35-55m) */}
              <rect
                x={padL + plotW - 158}
                y={y60 - 18}
                width={154}
                height={15}
                rx={4}
                fill="#FEF3C7"
                stroke="#F59E0B"
                strokeWidth={0.75}
              />
              <text
                x={padL + plotW - 152}
                y={y60 - 7.5}
                className="fill-amber-800 font-mono text-[9.5px] font-bold"
              >
                60°C Hot &amp; Crisp Threshold
              </text>

              {/* X-Axis Labels */}
              {[0, 10, 20, 30, 40, 50].map((m) => (
                <text
                  key={m}
                  x={xScale(m)}
                  y={height - 10}
                  textAnchor="middle"
                  className="fill-slate-400 font-mono text-[10px]"
                >
                  {m}m
                </text>
              ))}

              {/* Solo Delivery Cold Curve */}
              <path
                d={soloPath}
                fill="none"
                stroke="#3B82F6"
                strokeWidth={2.5}
                strokeDasharray="6 4"
                strokeLinecap="round"
              />

              {/* Campus Express Hot Curve */}
              <path
                d={expressPath}
                fill="none"
                stroke="url(#expressLineGrad)"
                strokeWidth={3.5}
                strokeLinecap="round"
                strokeLinejoin="round"
              />

              {/* Express Arrival Highlight Pin + Top Leader Callout (Zero overlap with 60°C badge) */}
              <line
                x1={expressArrivalX}
                y1={expressBadgeY + 24}
                x2={expressArrivalX}
                y2={padT + plotH}
                stroke="#1BA672"
                strokeWidth={1.2}
                strokeDasharray="3 3"
                opacity={0.7}
              />
              <circle
                cx={expressArrivalX}
                cy={expressArrivalY}
                r={6}
                fill="#1BA672"
                stroke="#FFFFFF"
                strokeWidth={2.5}
              />
              <g transform={`translate(${expressBadgeX}, ${expressBadgeY})`}>
                <rect
                  width={144}
                  height={24}
                  rx={7}
                  fill="#1BA672"
                />
                <text x={8} y={15.5} className="fill-white font-mono text-[10px] font-bold">
                  Express: {thermal.express_arrival_c.toFixed(1)}°C ({thermal.express_post_cook_mins}m)
                </text>
              </g>

              {/* Solo Arrival Highlight Pin */}
              <circle
                cx={soloArrivalX}
                cy={soloArrivalY}
                r={5.5}
                fill="#3B82F6"
                stroke="#FFFFFF"
                strokeWidth={2}
              />
              <g transform={`translate(${soloBadgeX}, ${soloBadgeY})`}>
                <rect
                  width={126}
                  height={24}
                  rx={7}
                  fill="#1E3A8A"
                />
                <text x={8} y={15.5} className="fill-white font-mono text-[10px] font-bold">
                  Solo: {thermal.solo_arrival_c.toFixed(1)}°C ({thermal.solo_transit_mins}m)
                </text>
              </g>

              {/* Interactive Hover Targets */}
              {curve.map((pt, idx) => (
                <g
                  key={pt.minute}
                  onMouseEnter={() => setHoverIdx(idx)}
                  className="cursor-crosshair"
                >
                  <rect
                    x={xScale(pt.minute) - 16}
                    y={padT}
                    width={32}
                    height={plotH}
                    fill="transparent"
                  />
                  {hoverIdx === idx && (
                    <line
                      x1={xScale(pt.minute)}
                      y1={padT}
                      x2={xScale(pt.minute)}
                      y2={padT + plotH}
                      stroke="#1C1F26"
                      strokeWidth={1}
                      opacity={0.3}
                    />
                  )}
                </g>
              ))}
            </svg>
          </div>
        </div>

        {/* Right: Side-by-Side Hot vs Cold Comparison Cards */}
        <div className="flex flex-col justify-between gap-3 lg:col-span-5">
          {/* Campus Express Card */}
          <div className="rounded-2xl border-2 border-swiggy-green/40 bg-gradient-to-br from-swiggy-green-light/70 to-white p-4">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 font-display text-xs font-extrabold uppercase tracking-wider text-swiggy-green">
                <Flame className="h-4 w-4 text-swiggy-orange" />
                Campus Express Wave
              </span>
              <span className="rounded-full bg-swiggy-green px-2.5 py-0.5 font-mono text-[10px] font-bold text-white">
                +{thermal.temp_advantage_c.toFixed(1)}°C HOTTER
              </span>
            </div>
            <div className="mt-3 grid grid-cols-3 gap-2">
              <div className="rounded-xl bg-white/90 p-2.5 border border-emerald-200/70">
                <div className="text-[10px] font-semibold text-swiggy-ink-muted">Arrival Temp</div>
                <div className="font-mono text-lg font-extrabold text-swiggy-green">
                  {thermal.express_arrival_c.toFixed(1)}°C
                </div>
                <div className="text-[10px] font-bold text-emerald-700">Hot &amp; Crisp</div>
              </div>
              <div className="rounded-xl bg-white/90 p-2.5 border border-emerald-200/70">
                <div className="text-[10px] font-semibold text-swiggy-ink-muted">Post-Cook</div>
                <div className="font-mono text-lg font-extrabold text-swiggy-ink">
                  {thermal.express_post_cook_mins}m
                </div>
                <div className="text-[10px] text-swiggy-ink-muted">Cook-Synced</div>
              </div>
              <div className="rounded-xl bg-white/90 p-2.5 border border-emerald-200/70">
                <div className="text-[10px] font-semibold text-swiggy-ink-muted">Wave Fee</div>
                <div className="font-mono text-lg font-extrabold text-swiggy-orange-dark">
                  {wave.current_fee_inr === 0 ? "₹0" : formatINR(wave.current_fee_inr)}
                </div>
                <div className="text-[10px] font-bold text-swiggy-green">
                  {wave.current_fee_inr === 0 ? "FREE!" : `Save ₹${wave.savings_per_student_inr}`}
                </div>
              </div>
            </div>
          </div>

          {/* Solo Delivery Cold Baseline */}
          <div className="rounded-2xl border border-blue-200 bg-swiggy-cold-light/70 p-4">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 font-display text-xs font-extrabold uppercase tracking-wider text-blue-800">
                <Snowflake className="h-4 w-4 text-swiggy-cold" />
                Normal Solo Order Baseline
              </span>
              <span className="rounded-full bg-blue-100 px-2.5 py-0.5 font-mono text-[10px] font-bold text-blue-700">
                COLD RISK
              </span>
            </div>
            <div className="mt-2.5 flex items-center justify-between gap-2 text-xs">
              <div>
                <span className="font-mono text-base font-extrabold text-blue-700">
                  {thermal.solo_arrival_c.toFixed(1)}°C Cold
                </span>
                <span className="mx-1.5 text-blue-300">•</span>
                <span className="font-mono font-bold text-swiggy-ink">
                  {thermal.solo_transit_mins}m transit
                </span>
                <span className="mx-1.5 text-blue-300">•</span>
                <span className="font-mono font-bold text-swiggy-ink">
                  {formatINR(wave.solo_fee_inr)} fee
                </span>
              </div>
            </div>
            <p className="mt-1.5 text-[11px] text-blue-900/75">
              1-to-1 rider waits for kitchen + {wave.distance_km} km highway + campus gate delay → food crosses below 60°C &amp; turns soggy.
            </p>
          </div>
        </div>
      </div>

      {/* Anchor-Cluster Dispatch & Physical Capacity Proof Strip */}
      <div className="border-t border-swiggy-border bg-white px-5 py-3">
        <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
          <div className="rounded-xl border border-swiggy-border bg-swiggy-cream/60 px-3 py-2">
            <div className="font-mono text-[10px] font-extrabold text-swiggy-orange-dark">
              ≤350m Cluster • 6m Load
            </div>
            <div className="text-[10px] text-swiggy-ink-muted">
              2–3 co-located kitchens; 35–36 km/h realistic run
            </div>
          </div>
          <div className="rounded-xl border border-swiggy-border bg-swiggy-cream/60 px-3 py-2">
            <div className="font-mono text-[10px] font-extrabold text-swiggy-ink">
              +4m Straggler Cutoff
            </div>
            <div className="text-[10px] text-swiggy-ink-muted">
              Rider departs on time; late dish auto-reroutes
            </div>
          </div>
          <div className="rounded-xl border border-emerald-200 bg-swiggy-green-light/50 px-3 py-2">
            <div className="font-mono text-[10px] font-extrabold text-swiggy-green">
              {worstStop1C.toFixed(1)}°C Worst Stop #1
            </div>
            <div className="text-[10px] text-swiggy-ink-muted">
              {wave.corridor_merged
                ? `2-stop merged worst-case (${worstStop1C.toFixed(1)}°C >60°C)`
                : `Even 2-stop merge lands ${worst2StopC.toFixed(1)}°C (>60°C)`}
            </div>
          </div>
          <div className="rounded-xl border border-swiggy-border bg-swiggy-cream/60 px-3 py-2">
            <div className="font-mono text-[10px] font-extrabold text-swiggy-ink">
              15-Meal EPP Rack Cap
            </div>
            <div className="text-[10px] text-swiggy-ink-muted">
              3-shelf vented box • Rider #2 auto-splits at 16+
            </div>
          </div>
        </div>
      </div>

      {/* 4-Stage Cook-to-Depart Visual Timeline */}
      <div className="border-t border-swiggy-border bg-swiggy-cream/40 px-5 py-4">
        <div className="mb-3 flex items-center justify-between">
          <span className="flex items-center gap-1.5 font-display text-xs font-extrabold uppercase tracking-wider text-swiggy-ink-muted">
            <Truck className="h-3.5 w-3.5 text-swiggy-orange" />
            Cook-to-Depart Wave Schedule ({wave.rider_name})
          </span>
          <span className="font-mono text-[11px] font-semibold text-swiggy-ink-muted">
            ETA Campus Point: <strong className="text-swiggy-ink">{wave.eta_campus_point}</strong>
          </span>
        </div>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          {timeline.map((stage, idx) => {
            const isActive = stage.status === "active";
            const isDone = stage.status === "done";
            return (
              <div
                key={stage.step}
                className={cn(
                  "relative rounded-2xl border p-3 transition-all",
                  isActive
                    ? "border-swiggy-orange bg-white shadow-sm ring-2 ring-swiggy-orange/15"
                    : isDone
                      ? "border-emerald-200 bg-emerald-50/50"
                      : "border-swiggy-border bg-white/75"
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={cn(
                      "inline-flex h-5 w-5 items-center justify-center rounded-full font-mono text-[10px] font-extrabold",
                      isActive
                        ? "bg-swiggy-orange text-white"
                        : isDone
                          ? "bg-swiggy-green text-white"
                          : "bg-swiggy-cream text-swiggy-ink-muted border border-swiggy-border"
                    )}
                  >
                    {isDone ? <CheckCircle2 className="h-3.5 w-3.5" /> : idx + 1}
                  </span>
                  <span
                    className={cn(
                      "inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 font-mono text-[10px] font-bold",
                      isActive
                        ? "bg-swiggy-orange-light text-swiggy-orange-dark"
                        : "bg-swiggy-cream text-swiggy-ink-muted"
                    )}
                  >
                    <Clock className="h-2.5 w-2.5" />
                    {stage.time_label}
                  </span>
                </div>
                <div className="mt-2 font-display text-xs font-extrabold text-swiggy-ink">
                  {stage.label}
                </div>
                <p className="mt-0.5 text-[11px] leading-snug text-swiggy-ink-muted">
                  {stage.detail}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

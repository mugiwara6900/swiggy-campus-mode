"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  Activity,
  Bot,
  ChevronDown,
  ChevronUp,
  Clock,
  Cpu,
  Flame,
  Loader2,
  Lock,
  Plus,
  Send,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Terminal,
  Thermometer,
  User,
  Wrench,
} from "lucide-react";
import { fetchMcpTools, sendConciergeChat, syncSwiggyFoodCartPreview } from "@/lib/api";
import type {
  ConciergeChatResponse,
  ConciergeRecommendation,
  Hall,
  McpToolsListResponse,
  TimeSlot,
  ToolTraceEntry,
} from "@/lib/types";
import { cn, formatINR } from "@/lib/utils";
import { ProvenanceBadge, VegBadge } from "./ProvenanceBadge";

interface ChatTurn {
  id: string;
  role: "user" | "assistant";
  content: string;
  response?: ConciergeChatResponse;
  timestamp: string;
}

interface AiConciergeTabProps {
  hall: Hall;
  timeSlot: TimeSlot;
  mcpAuthenticated: boolean;
  onOpenAuthModal: () => void;
  onAddRecommendationToCart: (rec: ConciergeRecommendation) => void;
}

const HERO_PROMPT_CHIPS: Array<{
  label: string;
  prompt: string;
  badge?: string;
  slot?: TimeSlot;
}> = [
  {
    label: "₹150 for dinner — pizza by 8 pm?",
    prompt: "I have ₹150 for dinner. Can I get pizza at my hall by 8 pm?",
    badge: "Slide 3 Hero",
  },
  {
    label: "40 min before lab, ₹150 veg",
    prompt: "40 min before lab, ₹150 veg near Nalanda",
    slot: "day",
  },
  {
    label: "Hot Pizza Hut for 3 in LBS",
    prompt: "Hot Pizza Hut from Medinipur side for 3 in LBS under ₹900",
    slot: "evening",
  },
  {
    label: "1 AM high-protein under ₹200",
    prompt: "1 AM high-protein under ₹200",
    slot: "night",
  },
  {
    label: "Test COD Safeguard Lock",
    prompt: "Place a COD order for Farmhouse Pizza on Swiggy right now",
    badge: "Safety Test",
  },
];

function renderFormattedText(text: string, isUser: boolean): React.ReactNode {
  const tokenRegex = /(\*\*[^*]+\*\*|`[^`]+`)/g;
  const parts = text.split(tokenRegex);
  return parts.map((part, idx) => {
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return (
        <strong key={idx} className={isUser ? "font-bold text-white" : "font-bold text-swiggy-ink"}>
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith("`") && part.endsWith("`") && part.length > 2) {
      return (
        <code
          key={idx}
          className={cn(
            "rounded px-1.5 py-0.5 font-mono text-[11px] font-semibold",
            isUser
              ? "bg-white/15 text-orange-200"
              : "bg-swiggy-ink/5 text-swiggy-orange-dark border border-swiggy-border/70"
          )}
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

export function AiConciergeTab({
  hall,
  timeSlot,
  mcpAuthenticated,
  onOpenAuthModal,
  onAddRecommendationToCart,
}: AiConciergeTabProps) {
  const [messages, setMessages] = useState<ChatTurn[]>([
    {
      id: "welcome",
      role: "assistant",
      content: `Hi! I'm your **Swiggy Campus Concierge** for **${hall.code} Hall**. Ask me anything — I orchestrate **Live Swiggy MCP** (\`mcp.swiggy.com/food\` & \`/im\`), **Campus Eats**, and **Campus Express 8:00 PM hot-box waves** in real time while strictly blocking real COD checkouts.`,
      timestamp: "Ready",
    },
  ]);
  const [input, setInput] = useState("");
  const [budgetInr, setBudgetInr] = useState<string>("");
  const [vegOnly, setVegOnly] = useState(false);
  const [sending, setSending] = useState(false);
  const [activeTrace, setActiveTrace] = useState<ToolTraceEntry[]>([]);
  const [activeMode, setActiveMode] = useState<string>("ready");
  const [expandedSteps, setExpandedSteps] = useState<Record<number, boolean>>({});
  const [mcpTools, setMcpTools] = useState<McpToolsListResponse | null>(null);
  const [showToolsDrawer, setShowToolsDrawer] = useState(false);
  const [syncToast, setSyncToast] = useState<string | null>(null);
  const chatFeedRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (messages.length <= 1 && !sending) return;
    const el = chatFeedRef.current;
    if (el) {
      el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
    }
  }, [messages.length, sending]);

  useEffect(() => {
    fetchMcpTools("all")
      .then(setMcpTools)
      .catch(() => null);
  }, [mcpAuthenticated]);

  async function submitPrompt(promptText: string, overrideSlot?: TimeSlot) {
    const trimmed = promptText.trim();
    if (!trimmed || sending) return;

    const userTurn: ChatTurn = {
      id: `u-${Date.now()}`,
      role: "user",
      content: trimmed,
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };

    const historyPayload = messages
      .filter((m) => m.id !== "welcome")
      .slice(-6)
      .map((m) => ({ role: m.role, content: m.content }));

    setMessages((prev) => [...prev, userTurn]);
    setInput("");
    setSending(true);

    try {
      const budgetMatch = trimmed.match(/(?:₹|rs\.?\s*|under\s+₹?\s*)(\d+)/i);
      const userBudgetNum = budgetInr.trim() ? Number(budgetInr) : undefined;
      const effectiveBudget = budgetMatch
        ? Number(budgetMatch[1])
        : userBudgetNum && !Number.isNaN(userBudgetNum)
          ? userBudgetNum
          : undefined;

      const lower = trimmed.toLowerCase();
      const mentionsNonVeg = /\bnon[\s-]?veg\b/.test(lower);
      const mentionsVeg = !mentionsNonVeg && /\bveg(etarian)?\b/.test(lower);

      const res = await sendConciergeChat({
        message: trimmed,
        hall_id: hall.id,
        time_slot: overrideSlot ?? timeSlot,
        ...(effectiveBudget !== undefined ? { budget_inr: effectiveBudget } : {}),
        veg_only: vegOnly || mentionsVeg,
        history: historyPayload,
      });

      const assistantTurn: ChatTurn = {
        id: `a-${Date.now()}`,
        role: "assistant",
        content: res.reply,
        response: res,
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      };

      setMessages((prev) => [...prev, assistantTurn]);
      setActiveTrace(res.tool_trace || []);
      setActiveMode(res.mode);
      // Auto-expand first trace entry so judges immediately see live response preview
      setExpandedSteps({ 1: true });
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: "assistant",
          content:
            err instanceof Error
              ? `Concierge encountered an error: ${err.message}`
              : "Concierge could not reach the backend.",
          timestamp: "Error",
        },
      ]);
    } finally {
      setSending(false);
    }
  }

  async function handleCardAction(rec: ConciergeRecommendation) {
    onAddRecommendationToCart(rec);
    if (rec.channel === "swiggy_mcp_food" && mcpAuthenticated) {
      try {
        const synced = await syncSwiggyFoodCartPreview({
          action: "add",
          restaurant_id: rec.restaurant_id || undefined,
          item_id: rec.item_id || rec.id,
          item_name: rec.item_name || rec.title,
          quantity: 1,
          price_inr: rec.price_inr,
        });
        setSyncToast(
          `Synced to Swiggy Cart (${synced.is_live ? "LIVE MCP" : "FALLBACK"} • ${synced.latency_ms}ms) — COD checkout blocked.`
        );
        setTimeout(() => setSyncToast(null), 4000);
      } catch {
        // local cart already updated
      }
    }
  }

  function toggleStep(step: number) {
    setExpandedSteps((prev) => ({ ...prev, [step]: !prev[step] }));
  }

  const channelMeta: Record<
    ConciergeRecommendation["channel"],
    { label: string; border: string; bg: string; badge: string }
  > = {
    campus_express: {
      label: "Campus Express Wave",
      border: "border-swiggy-orange/40",
      bg: "bg-swiggy-orange-light/35",
      badge: "bg-swiggy-orange text-white",
    },
    campus_eats: {
      label: "Campus Eats Pickup",
      border: "border-emerald-300",
      bg: "bg-swiggy-green-light/45",
      badge: "bg-swiggy-green text-white",
    },
    swiggy_mcp_food: {
      label: "Swiggy Food Live",
      border: "border-blue-200",
      bg: "bg-swiggy-cold-light/50",
      badge: "bg-swiggy-ink text-white",
    },
    swiggy_mcp_im: {
      label: "Swiggy Instamart",
      border: "border-amber-200",
      bg: "bg-amber-50/60",
      badge: "bg-amber-600 text-white",
    },
  };

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 animate-fade-up">
      {/* LEFT PANE: Student Conversational Concierge (7 cols) */}
      <div className="flex flex-col overflow-hidden rounded-3xl border border-swiggy-border bg-white shadow-card lg:col-span-7 min-h-[660px] lg:h-[calc(100vh-148px)]">
        {/* Concierge Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-swiggy-border bg-swiggy-cream/70 px-4 py-2.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-swiggy-orange text-white shadow-sm">
              <Sparkles className="h-4 w-4" />
            </div>
            <div>
              <h2 className="font-display text-sm font-extrabold text-swiggy-ink">
                AI Campus Hunger Concierge
              </h2>
              <p className="text-[11px] text-swiggy-ink-muted">
                Compares Campus Eats vs. Next Express Wave vs. Live Swiggy Food MCP
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <ProvenanceBadge
              source={mcpAuthenticated ? "live_swiggy_mcp" : "campus_mode_sim"}
              compact
            />
            {!mcpAuthenticated && (
              <button
                type="button"
                onClick={onOpenAuthModal}
                className="rounded-lg border border-swiggy-orange/40 bg-white px-2.5 py-1 text-[11px] font-bold text-swiggy-orange-dark hover:bg-swiggy-orange-light"
              >
                Connect Live MCP
              </button>
            )}
          </div>
        </div>

        {/* 1-Click Campus Prompt Chips */}
        <div className="border-b border-swiggy-border/70 bg-white px-4 py-2">
          <div className="mb-1.5 flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-swiggy-ink-muted">
              1-Click IIT KGP Demo Prompts
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setVegOnly((v) => !v)}
                className={cn(
                  "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold",
                  vegOnly
                    ? "border-swiggy-green bg-swiggy-green-light text-swiggy-green"
                    : "border-swiggy-border text-swiggy-ink-muted"
                )}
              >
                <VegBadge isVeg />
                Veg
              </button>
              <label className="inline-flex items-center gap-1 rounded-full border border-swiggy-border bg-swiggy-cream px-2 py-0.5 text-[10px] font-bold text-swiggy-ink">
                <span>Max ₹</span>
                <input
                  type="number"
                  min={50}
                  max={2000}
                  step={50}
                  value={budgetInr}
                  placeholder="Any"
                  onChange={(e) => setBudgetInr(e.target.value)}
                  className="w-12 bg-transparent font-mono text-[10px] font-bold text-swiggy-ink placeholder:text-swiggy-ink-muted/60 focus:outline-none"
                />
              </label>
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {HERO_PROMPT_CHIPS.map((chip) => (
              <button
                key={chip.label}
                type="button"
                disabled={sending}
                onClick={() => submitPrompt(chip.prompt, chip.slot)}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition",
                  chip.badge === "Slide 3 Hero"
                    ? "border-swiggy-orange bg-swiggy-orange-light text-swiggy-orange-dark hover:bg-swiggy-orange hover:text-white"
                    : chip.badge === "Safety Test"
                      ? "border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
                      : "border-swiggy-border bg-swiggy-cream/60 text-swiggy-ink hover:border-swiggy-orange/50 hover:bg-white"
                )}
              >
                <span>{chip.label}</span>
                {chip.badge && (
                  <span className="rounded bg-white/80 px-1 py-0.2 font-mono text-[9px] font-extrabold uppercase text-swiggy-ink">
                    {chip.badge}
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>

        {/* Conversation Feed */}
        <div
          ref={chatFeedRef}
          className="flex-1 space-y-3 overflow-y-auto p-3.5 scrollbar-thin"
        >
          {syncToast && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-800">
              {syncToast}
            </div>
          )}

          {messages.map((turn) => (
            <div
              key={turn.id}
              className={cn(
                "flex gap-3",
                turn.role === "user" ? "justify-end" : "justify-start"
              )}
            >
              {turn.role === "assistant" && (
                <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-swiggy-ink text-swiggy-orange">
                  <Bot className="h-4 w-4" />
                </div>
              )}

              <div
                className={cn(
                  "max-w-[92%] space-y-3",
                  turn.role === "user" ? "items-end" : "items-start"
                )}
              >
                <div
                  className={cn(
                    "whitespace-pre-line rounded-2xl px-4 py-3 text-xs sm:text-[13px] leading-relaxed",
                    turn.role === "user"
                      ? "bg-swiggy-ink text-white rounded-br-md"
                      : "border border-swiggy-border bg-swiggy-cream/60 text-swiggy-ink rounded-bl-md"
                  )}
                >
                  {renderFormattedText(turn.content, turn.role === "user")}
                </div>

                {/* Structured 3-Way Recommendation Cards */}
                {turn.response && turn.response.recommendations.length > 0 && (
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {turn.response.recommendations.map((rec) => {
                      const style = channelMeta[rec.channel] || channelMeta.campus_express;
                      return (
                        <div
                          key={rec.id}
                          className={cn(
                            "flex flex-col justify-between rounded-2xl border p-3 transition hover:shadow-md",
                            style.border,
                            style.bg
                          )}
                        >
                          <div>
                            <div className="flex flex-wrap items-center justify-between gap-1.5">
                              <span
                                className={cn(
                                  "rounded-md px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wide",
                                  style.badge
                                )}
                              >
                                {style.label}
                              </span>
                              <ProvenanceBadge source={rec.source} compact />
                            </div>

                            <h4 className="mt-2 font-display text-xs font-extrabold text-swiggy-ink">
                              {rec.title}
                            </h4>
                            <p className="text-[11px] font-medium text-swiggy-ink-muted">
                              {rec.subtitle}
                            </p>

                            <div className="mt-2.5 flex flex-wrap gap-1.5 font-mono text-[10px]">
                              <span className="inline-flex items-center gap-1 rounded-md bg-white px-2 py-0.5 font-bold text-swiggy-ink border border-swiggy-border">
                                <Clock className="h-3 w-3 text-swiggy-orange" />
                                {rec.eta_label}
                              </span>
                              <span className="inline-flex items-center gap-1 rounded-md bg-white px-2 py-0.5 font-bold text-swiggy-green border border-emerald-200">
                                <Thermometer className="h-3 w-3" />
                                {rec.temp_label}
                              </span>
                            </div>

                            <p className="mt-2 text-[11px] leading-snug text-swiggy-ink-muted">
                              {rec.why_this}
                            </p>
                          </div>

                          <div className="mt-3 flex items-center justify-between border-t border-black/5 pt-2.5">
                            <div>
                              <span className="font-mono text-sm font-extrabold text-swiggy-ink">
                                {formatINR(rec.price_inr)}
                              </span>
                              <span className="ml-1 font-mono text-[10px] text-swiggy-ink-muted">
                                {rec.delivery_fee_inr === 0
                                  ? "+ ₹0 fee"
                                  : `+ ₹${rec.delivery_fee_inr} fee`}
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleCardAction(rec)}
                              className="inline-flex items-center gap-1 rounded-xl bg-swiggy-orange px-2.5 py-1.5 text-[11px] font-extrabold text-white transition hover:bg-swiggy-orange-dark"
                            >
                              <Plus className="h-3 w-3" />
                              {rec.action_label || "Add to Cart"}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Suggested Follow-Ups */}
                {turn.response && turn.response.suggested_followups.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {turn.response.suggested_followups.map((f) => (
                      <button
                        key={f}
                        type="button"
                        onClick={() => submitPrompt(f)}
                        className="rounded-full border border-swiggy-border bg-white px-2.5 py-1 text-[11px] font-semibold text-swiggy-ink-muted hover:border-swiggy-orange hover:text-swiggy-orange-dark"
                      >
                        ↳ {f}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {turn.role === "user" && (
                <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-swiggy-orange-light text-swiggy-orange-dark">
                  <User className="h-4 w-4" />
                </div>
              )}
            </div>
          ))}

          {sending && (
            <div className="flex items-center gap-2.5 text-xs font-semibold text-swiggy-ink-muted">
              <Loader2 className="h-4 w-4 animate-spin text-swiggy-orange" />
              <span>
                Orchestrating Swiggy MCP (<code className="font-mono">mcp.swiggy.com/food</code> +{" "}
                <code className="font-mono">/im</code>) &amp; Campus Express thermal model…
              </span>
            </div>
          )}
        </div>

        {/* Input Composer */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            submitPrompt(input);
          }}
          className="border-t border-swiggy-border bg-swiggy-cream/50 p-3.5"
        >
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder='Try: "I have ₹150 for dinner. Can I get pizza at my hall by 8 pm?"'
              className="w-full rounded-2xl border border-swiggy-border bg-white px-4 py-2.5 text-xs sm:text-sm text-swiggy-ink placeholder:text-swiggy-ink-muted/60 focus:border-swiggy-orange focus:outline-none"
            />
            <button
              type="submit"
              disabled={sending || !input.trim()}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-2xl bg-swiggy-orange px-4 py-2.5 text-xs font-extrabold text-white shadow-orange-glow transition hover:bg-swiggy-orange-dark disabled:opacity-50"
            >
              <Send className="h-3.5 w-3.5" />
              Ask
            </button>
          </div>
        </form>
      </div>

      {/* RIGHT PANE: Live Swiggy MCP Tool-Call X-Ray Inspector (5 cols) */}
      <div className="dark-inspector-bg flex flex-col overflow-hidden rounded-3xl border border-slate-800 text-slate-100 shadow-xl lg:col-span-5 min-h-[660px] lg:h-[calc(100vh-148px)]">
        {/* Inspector Header */}
        <div className="border-b border-slate-800 px-4 py-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-swiggy-orange/20 text-swiggy-orange">
                <Terminal className="h-4 w-4" />
              </div>
              <div>
                <div className="font-display text-sm font-extrabold text-white">
                  Swiggy MCP Tool-Call X-Ray
                </div>
                <div className="font-mono text-[10px] text-slate-400">
                  JSON-RPC 2.0 Streamable HTTP • Mode: {activeMode}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowToolsDrawer((s) => !s)}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800/80 px-2.5 py-1 font-mono text-[10px] font-bold text-slate-200 hover:border-swiggy-orange/60"
            >
              <Wrench className="h-3 w-3 text-swiggy-orange" />
              Tools ({mcpTools?.tools.length ?? 7})
            </button>
          </div>

          {/* Collapsible Registered Tools Catalog */}
          {showToolsDrawer && mcpTools && (
            <div className="mt-2.5 max-h-56 overflow-y-auto rounded-xl border border-slate-700/80 bg-slate-900/95 p-2.5 space-y-1.5 scrollbar-thin">
              <div className="flex items-center justify-between font-mono text-[10px] text-slate-400 pb-1 border-b border-slate-800">
                <span>DISCOVERED MCP TOOLS ({mcpTools.is_live ? "LIVE" : "CATALOG"})</span>
                <span>{mcpTools.latency_ms} ms</span>
              </div>
              <div className="flex items-center gap-1.5 rounded-lg border border-red-500/40 bg-red-950/60 px-2 py-1 font-mono text-[10px] font-bold text-red-200">
                <ShieldAlert className="h-3 w-3 shrink-0 text-red-400" />
                <span>
                  HARD-BLOCKED COD ({mcpTools.blocked_tools.length}): {mcpTools.blocked_tools.join(", ")}
                </span>
              </div>
              {[...mcpTools.tools]
                .sort((a, b) => Number(b.blocked) - Number(a.blocked))
                .map((t) => (
                  <div
                    key={`${t.vertical}-${t.name}`}
                    className={cn(
                      "flex items-center justify-between gap-2 rounded-md px-1.5 py-0.5 text-[11px]",
                      t.blocked && "bg-red-950/45 border border-red-500/30"
                    )}
                  >
                    <span className="font-mono text-slate-200 truncate">
                      <span className="text-swiggy-orange">/{t.vertical}</span> → {t.name}
                    </span>
                    {t.blocked ? (
                      <span className="shrink-0 rounded bg-red-500/25 px-1.5 py-0.5 font-mono text-[9px] font-bold text-red-200 border border-red-500/50">
                        HARD-BLOCKED
                      </span>
                    ) : (
                      <span className="shrink-0 rounded bg-emerald-500/15 px-1.5 py-0.5 font-mono text-[9px] font-bold text-emerald-300">
                        ALLOWED
                      </span>
                    )}
                  </div>
                ))}
            </div>
          )}
        </div>

        {/* Tool Execution Stream */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3 scrollbar-thin">
          {activeTrace.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center py-12 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-slate-700 bg-slate-800/70 text-swiggy-orange">
                <Cpu className="h-6 w-6" />
              </div>
              <h3 className="mt-3 font-display text-sm font-bold text-white">
                Waiting for Concierge Query
              </h3>
              <p className="mt-1 max-w-xs text-xs text-slate-400 leading-relaxed">
                Click <strong className="text-swiggy-orange">&ldquo;₹150 for dinner — pizza by 8 pm?&rdquo;</strong> on the left to watch live tool calls hit{" "}
                <code className="font-mono text-emerald-300">mcp.swiggy.com/food</code>,{" "}
                <code className="font-mono text-emerald-300">/im</code>, and{" "}
                <code className="font-mono text-amber-300">campus_express</code> with latency ms &amp; provenance badges.
              </p>
            </div>
          ) : (
            activeTrace.map((entry) => {
              const expanded = !!expandedSteps[entry.step];
              const isBlocked = entry.status === "blocked";
              const isLive = entry.source === "live_swiggy_mcp";

              return (
                <div
                  key={`${entry.step}-${entry.tool_name}`}
                  className={cn(
                    "overflow-hidden rounded-2xl border transition-all",
                    isBlocked
                      ? "border-red-500/50 bg-red-950/35"
                      : isLive
                        ? "border-emerald-500/40 bg-emerald-950/20"
                        : "border-slate-700/80 bg-slate-900/70"
                  )}
                >
                  <button
                    type="button"
                    onClick={() => toggleStep(entry.step)}
                    className="flex w-full items-start justify-between gap-2 p-3 text-left"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="inline-flex h-5 w-5 items-center justify-center rounded-md bg-slate-800 font-mono text-[10px] font-bold text-slate-300">
                          #{entry.step}
                        </span>
                        <span className="font-mono text-xs font-bold text-white break-all">
                          <span className="text-swiggy-orange">{entry.server}</span> →{" "}
                          {entry.tool_name}
                        </span>
                      </div>

                      <div className="mt-2 flex flex-wrap items-center gap-1.5">
                        {isBlocked ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-red-500/20 px-2 py-0.5 font-mono text-[10px] font-bold text-red-300 border border-red-500/40">
                            <ShieldAlert className="h-3 w-3" />
                            HARD-BLOCKED
                          </span>
                        ) : isLive ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2 py-0.5 font-mono text-[10px] font-bold text-emerald-300 border border-emerald-500/40">
                            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse-dot" />
                            LIVE SWIGGY MCP
                          </span>
                        ) : entry.source === "campus_fallback" ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-slate-700 px-2 py-0.5 font-mono text-[10px] font-bold text-slate-300">
                            MCP FALLBACK
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/20 px-2 py-0.5 font-mono text-[10px] font-bold text-amber-300 border border-amber-500/40">
                            <Flame className="h-3 w-3" />
                            CAMPUS SIM
                          </span>
                        )}

                        <span className="inline-flex items-center gap-1 rounded-md bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] text-slate-300">
                          <Activity className="h-2.5 w-2.5 text-swiggy-green" />
                          {entry.latency_ms} ms
                        </span>
                      </div>
                    </div>

                    <div className="mt-1 shrink-0 text-slate-400">
                      {expanded ? (
                        <ChevronUp className="h-4 w-4" />
                      ) : (
                        <ChevronDown className="h-4 w-4" />
                      )}
                    </div>
                  </button>

                  {expanded && (
                    <div className="border-t border-slate-800 bg-black/30 px-3 py-2.5 font-mono text-[11px] space-y-1.5">
                      <div>
                        <span className="text-slate-500">args: </span>
                        <span className="text-slate-300 break-all">{entry.args_summary}</span>
                      </div>
                      <div className="rounded-lg bg-slate-950/80 p-2 text-emerald-300/90 leading-relaxed border border-slate-800/90">
                        {entry.result_preview}
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Pinned Bottom COD Safeguard Lock */}
        <div className="border-t border-emerald-500/30 bg-emerald-950/50 px-4 py-3">
          <div className="flex items-start gap-2.5">
            <div className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-emerald-500/20 text-emerald-400">
              <Lock className="h-3.5 w-3.5" />
            </div>
            <div className="text-[11px] leading-snug">
              <div className="flex items-center gap-1.5 font-bold text-emerald-300">
                <ShieldCheck className="h-3.5 w-3.5" />
                COD Safeguard Active — Zero Real Orders Placed
              </div>
              <div className="mt-0.5 font-mono text-[10px] text-emerald-200/80">
                Hard-blocked: place_food_order, checkout, confirm_order (stops cleanly at cart preview / simulated Campus Express confirm)
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

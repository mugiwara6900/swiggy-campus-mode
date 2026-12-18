"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  CheckCircle2,
  Copy,
  ExternalLink,
  KeyRound,
  Loader2,
  LogOut,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  X,
} from "lucide-react";
import {
  exchangeSwiggyCode,
  fetchAuthStatus,
  logoutSwiggyAuth,
  startSwiggyAuth,
} from "@/lib/api";
import type { SwiggyAuthStartResponse, SwiggyAuthStatusResponse } from "@/lib/types";
import { SwiggyMark } from "./ProvenanceBadge";

interface SwiggyOAuthModalProps {
  open: boolean;
  onClose: () => void;
  authStatus: SwiggyAuthStatusResponse;
  onAuthChanged: (status: SwiggyAuthStatusResponse) => void;
  backendOffline: boolean;
}

export function SwiggyOAuthModal({
  open,
  onClose,
  authStatus,
  onAuthChanged,
  backendOffline,
}: SwiggyOAuthModalProps) {
  const [startData, setStartData] = useState<SwiggyAuthStartResponse | null>(null);
  const [callbackInput, setCallbackInput] = useState("");
  const [loadingStart, setLoadingStart] = useState(false);
  const [loadingExchange, setLoadingExchange] = useState(false);
  const [loadingRefresh, setLoadingRefresh] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [redirectMode, setRedirectMode] = useState<"same_origin" | "fastapi">("same_origin");

  const onAuthChangedRef = useRef(onAuthChanged);
  onAuthChangedRef.current = onAuthChanged;

  const preferredRedirectUri =
    redirectMode === "same_origin" &&
    typeof window !== "undefined" &&
    ["localhost", "127.0.0.1"].includes(window.location.hostname)
      ? `${window.location.origin}/callback`
      : "http://127.0.0.1:8000/callback";

  // Auto-check OAuth status via focus, postMessage, BroadcastChannel, localStorage & 2s polling while OAuth is active
  useEffect(() => {
    if (!open || authStatus.authenticated || backendOffline) return;
    let active = true;
    async function syncOnReturn() {
      try {
        const updated = await fetchAuthStatus();
        if (active) {
          onAuthChangedRef.current(updated);
          if (updated.authenticated) {
            setSuccessMsg("Connected to Live Swiggy MCP automatically!");
          }
        }
      } catch {
        // ignore transient network errors
      }
    }
    syncOnReturn();

    function handleMessage(event: MessageEvent) {
      if (event.data && event.data.type === "SWIGGY_MCP_AUTH_SUCCESS") {
        syncOnReturn();
      }
    }
    function handleStorage(event: StorageEvent) {
      if (event.key === "swiggy_mcp_auth_success") {
        syncOnReturn();
      }
    }

    let channel: BroadcastChannel | null = null;
    try {
      if (typeof BroadcastChannel !== "undefined") {
        channel = new BroadcastChannel("swiggy-mcp-auth");
        channel.onmessage = (event) => {
          if (event.data && event.data.type === "SWIGGY_MCP_AUTH_SUCCESS") {
            syncOnReturn();
          }
        };
      }
    } catch {
      channel = null;
    }

    const pollTimer = startData ? window.setInterval(syncOnReturn, 2000) : null;

    window.addEventListener("focus", syncOnReturn);
    window.addEventListener("message", handleMessage);
    window.addEventListener("storage", handleStorage);
    return () => {
      active = false;
      if (pollTimer !== null) window.clearInterval(pollTimer);
      window.removeEventListener("focus", syncOnReturn);
      window.removeEventListener("message", handleMessage);
      window.removeEventListener("storage", handleStorage);
      if (channel) channel.close();
    };
  }, [open, authStatus.authenticated, backendOffline, startData]);

  // Close modal cleanly on Escape key
  useEffect(() => {
    if (!open) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        onClose();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  async function handleStartOAuth() {
    setError(null);
    setSuccessMsg(null);
    setLoadingStart(true);
    try {
      const res = await startSwiggyAuth(preferredRedirectUri);
      setStartData(res);
      if (typeof window !== "undefined") {
        window.open(res.authorize_url, "_blank");
      }
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : "Could not start Swiggy MCP OAuth. Make sure FastAPI is running on localhost:8000."
      );
    } finally {
      setLoadingStart(false);
    }
  }

  async function handleExchange() {
    if (!callbackInput.trim()) {
      setError("Paste the full redirect URL (e.g. http://localhost/callback?code=...&state=...) or the authorization code.");
      return;
    }
    setError(null);
    setSuccessMsg(null);
    setLoadingExchange(true);
    try {
      const trimmed = callbackInput.trim();
      const payload = trimmed.includes("http") || trimmed.includes("code=")
        ? { callback_url: trimmed, state: startData?.state }
        : { code: trimmed, state: startData?.state };
      const res = await exchangeSwiggyCode(payload);
      const updated = await fetchAuthStatus();
      onAuthChanged(updated);
      setSuccessMsg(res.message || "Connected to Live Swiggy MCP!");
      setCallbackInput("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to exchange authorization code.");
    } finally {
      setLoadingExchange(false);
    }
  }

  async function handleRefreshStatus() {
    setError(null);
    setLoadingRefresh(true);
    try {
      const updated = await fetchAuthStatus();
      onAuthChanged(updated);
      if (updated.authenticated) {
        setSuccessMsg("Verified live Swiggy MCP OAuth session!");
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to check status.");
    } finally {
      setLoadingRefresh(false);
    }
  }

  async function handleLogout() {
    setError(null);
    setSuccessMsg(null);
    try {
      await logoutSwiggyAuth();
      const updated = await fetchAuthStatus();
      onAuthChanged(updated);
      setStartData(null);
      setSuccessMsg("Disconnected Swiggy MCP session.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Logout failed.");
    }
  }

  function copyAuthorizeUrl() {
    if (!startData?.authorize_url) return;
    navigator.clipboard.writeText(startData.authorize_url);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  const effectiveRedirectUri = startData?.redirect_uri || preferredRedirectUri || authStatus.redirect_uri;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-swiggy-ink/60 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Swiggy MCP Live Connection"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative w-full max-w-xl overflow-hidden rounded-3xl border border-swiggy-border bg-white shadow-2xl animate-fade-up">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-swiggy-border bg-swiggy-cream px-6 py-4">
          <div className="flex items-center gap-3">
            <SwiggyMark className="h-9 w-9" />
            <div>
              <h2 className="font-display text-base font-extrabold text-swiggy-ink">
                Swiggy MCP Live Connection (OAuth 2.1 + PKCE)
              </h2>
              <p className="text-xs text-swiggy-ink-muted">
                RFC 7591 Dynamic Client Registration • mcp.swiggy.com/food &amp; /im
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-1.5 text-swiggy-ink-muted hover:bg-white hover:text-swiggy-ink"
            aria-label="Close OAuth modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-4 p-6">
          {backendOffline && (
            <div className="rounded-2xl border border-amber-300 bg-amber-50 p-3.5 text-xs text-amber-900">
              <strong>FastAPI Backend Offline:</strong> Start{" "}
              <code className="rounded bg-amber-100 px-1 py-0.5 font-mono">
                uvicorn app.main:app --port 8000
              </code>{" "}
              in <code className="font-mono">backend/</code> to run live Swiggy MCP OAuth. Until then, Campus Mode runs seamlessly in offline simulation mode.
            </div>
          )}

          {/* Current Status Card */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-swiggy-border bg-swiggy-cream/60 p-4">
            <div className="flex items-center gap-3">
              {authStatus.authenticated ? (
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
                  <CheckCircle2 className="h-5 w-5" />
                </div>
              ) : (
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-swiggy-orange-light text-swiggy-orange">
                  <KeyRound className="h-5 w-5" />
                </div>
              )}
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-display text-sm font-bold text-swiggy-ink">
                    {authStatus.authenticated ? "Connected to Live Swiggy MCP" : "Not Connected (Using Campus Mode Sim)"}
                  </span>
                </div>
                <p className="font-mono text-[11px] text-swiggy-ink-muted">
                  Redirect URI: {effectiveRedirectUri}
                  {authStatus.expires_at ? ` • Expires ${new Date(authStatus.expires_at).toLocaleTimeString()}` : ""}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleRefreshStatus}
                disabled={loadingRefresh}
                className="inline-flex items-center gap-1.5 rounded-xl border border-swiggy-border bg-white px-3 py-1.5 text-xs font-semibold text-swiggy-ink hover:bg-swiggy-cream"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${loadingRefresh ? "animate-spin" : ""}`} />
                Check
              </button>
              {authStatus.authenticated && (
                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Disconnect
                </button>
              )}
            </div>
          </div>

          {/* COD Safety Guarantee */}
          <div className="flex items-start gap-2.5 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-3.5">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-swiggy-green" />
            <div className="text-xs text-emerald-900">
              <span className="font-bold">Swiggy Builders COD Safeguard Enabled:</span>{" "}
              <code className="font-mono text-[11px] font-semibold">
                {(authStatus.blocked_tools || ["place_food_order", "checkout", "confirm_order"]).join(", ")}
              </code>{" "}
              are hard-blocked in the backend MCP client. Connecting your Swiggy account ONLY reads real restaurants, menus, Instamart products, and cart previews — it can NEVER place a real COD order.
            </div>
          </div>

          {/* OAuth Flow Controls */}
          {!authStatus.authenticated && (
            <div className="space-y-4">
              <div className="rounded-2xl border border-swiggy-border p-4">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-swiggy-orange-dark">
                      Step 1 • Direct Consent
                    </span>
                    <h3 className="font-display text-sm font-bold text-swiggy-ink">
                      Authorize via Swiggy Phone + OTP
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={handleStartOAuth}
                    disabled={loadingStart || backendOffline}
                    className="inline-flex items-center gap-2 rounded-xl bg-swiggy-orange px-4 py-2 text-xs font-bold text-white shadow-orange-glow transition hover:bg-swiggy-orange-dark disabled:opacity-50"
                  >
                    {loadingStart ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <ExternalLink className="h-3.5 w-3.5" />
                    )}
                    Launch Swiggy OAuth
                  </button>
                </div>

                <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-swiggy-border bg-swiggy-cream/70 px-3 py-2 text-[11px]">
                  <span className="font-semibold text-swiggy-ink-muted">Callback Target:</span>
                  <div className="inline-flex rounded-lg border border-swiggy-border bg-white p-0.5 font-mono text-[10px]">
                    <button
                      type="button"
                      onClick={() => setRedirectMode("same_origin")}
                      className={`rounded-md px-2 py-0.5 font-bold transition ${
                        redirectMode === "same_origin"
                          ? "bg-swiggy-orange text-white"
                          : "text-swiggy-ink-muted hover:text-swiggy-ink"
                      }`}
                    >
                      localhost:3000/callback (Recommended)
                    </button>
                    <button
                      type="button"
                      onClick={() => setRedirectMode("fastapi")}
                      className={`rounded-md px-2 py-0.5 font-bold transition ${
                        redirectMode === "fastapi"
                          ? "bg-swiggy-ink text-white"
                          : "text-swiggy-ink-muted hover:text-swiggy-ink"
                      }`}
                    >
                      127.0.0.1:8000/callback
                    </button>
                  </div>
                </div>

                <p className="mt-2 rounded-xl border border-amber-200 bg-amber-50/80 px-3 py-2 text-[11px] text-amber-900">
                  <strong>Tip:</strong> Same-origin <code className="font-mono">localhost:3000/callback</code> avoids Chromium IPv4 loopback blocks. If an IDE webview pauses on <em>&ldquo;Signed in · Swiggy&rdquo;</em>, open the copied Auth URL in Chrome/Edge (instant cookie auto-redirect) or paste the Signed-in URL into Step 2 below.
                </p>

                {startData && (
                  <div className="mt-3 space-y-2 rounded-xl bg-swiggy-cream p-3 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[11px] text-swiggy-ink-muted truncate">
                        Redirect: {startData.redirect_uri} • State: {startData.state.slice(0, 12)}…
                      </span>
                      <button
                        type="button"
                        onClick={copyAuthorizeUrl}
                        className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-swiggy-border bg-white px-2 py-1 text-[11px] font-semibold text-swiggy-ink hover:bg-swiggy-orange-light"
                      >
                        <Copy className="h-3 w-3" />
                        {copied ? "Copied URL!" : "Copy Auth URL"}
                      </button>
                    </div>
                    <p className="text-[11px] text-swiggy-ink-muted leading-relaxed">
                      {startData.manual_fallback_instructions}
                    </p>
                  </div>
                )}
              </div>

              {/* Step 2: Paste Callback URL Fallback */}
              <div className="rounded-2xl border border-swiggy-border p-4">
                <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-swiggy-ink-muted">
                  Step 2 • Auto-Callback Check or Manual Paste Fallback
                </span>
                <p className="mt-0.5 text-xs text-swiggy-ink-muted">
                  If Swiggy auto-redirects to{" "}
                  <code className="font-mono text-[11px]">{effectiveRedirectUri}</code>, just click{" "}
                  <strong>Check</strong> above. Otherwise paste the full redirected URL below:
                </p>
                <div className="mt-2.5 flex gap-2">
                  <input
                    type="text"
                    value={callbackInput}
                    onChange={(e) => setCallbackInput(e.target.value)}
                    placeholder={`${effectiveRedirectUri}?code=...&state=...`}
                    className="w-full rounded-xl border border-swiggy-border bg-swiggy-cream/50 px-3 py-2 font-mono text-xs text-swiggy-ink placeholder:text-swiggy-ink-muted/60 focus:border-swiggy-orange focus:bg-white focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleExchange}
                    disabled={loadingExchange || backendOffline}
                    className="shrink-0 inline-flex items-center gap-1.5 rounded-xl bg-swiggy-ink px-4 py-2 text-xs font-bold text-white hover:bg-swiggy-ink/90 disabled:opacity-50"
                  >
                    {loadingExchange && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                    Verify Code
                  </button>
                </div>
              </div>
            </div>
          )}

          {error && (
            <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {successMsg && (
            <div className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-800">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-swiggy-green" />
              <span>{successMsg}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

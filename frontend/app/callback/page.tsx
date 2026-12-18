"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { CheckCircle2, Loader2, ShieldAlert, ShieldCheck } from "lucide-react";
import { exchangeSwiggyCode } from "@/lib/api";
import { SwiggyMark } from "@/components/ProvenanceBadge";

export default function SwiggyOAuthCallbackPage() {
  const [status, setStatus] = useState<"loading" | "success" | "error">("loading");
  const [message, setMessage] = useState<string>(
    "Completing Swiggy MCP OAuth 2.1 + PKCE token exchange…"
  );

  useEffect(() => {
    let active = true;

    async function completeExchange() {
      const params = new URLSearchParams(window.location.search);
      const error = params.get("error");
      const code = params.get("code");
      const state = params.get("state") || undefined;

      if (error) {
        if (!active) return;
        setStatus("error");
        setMessage(`Swiggy OAuth returned an error: ${error}`);
        return;
      }

      if (!code) {
        if (!active) return;
        setStatus("error");
        setMessage(
          "Missing authorization code in callback URL. Close this tab and click 'Launch Swiggy OAuth' again for a fresh PKCE session."
        );
        return;
      }

      try {
        const res = await exchangeSwiggyCode({ code, state });
        if (!active) return;
        setStatus("success");
        setMessage(
          res.message ||
            "Live Swiggy Food, Instamart & Dineout MCP tools are now authenticated!"
        );

        // Notify the parent Campus Mode window via all 3 same-origin channels
        try {
          if (typeof BroadcastChannel !== "undefined") {
            const ch = new BroadcastChannel("swiggy-mcp-auth");
            ch.postMessage({ type: "SWIGGY_MCP_AUTH_SUCCESS", at: Date.now() });
            ch.close();
          }
        } catch {
          // ignore unsupported channel
        }
        try {
          localStorage.setItem("swiggy_mcp_auth_success", String(Date.now()));
        } catch {
          // ignore storage restrictions
        }
        try {
          if (window.opener && !window.opener.closed) {
            window.opener.postMessage(
              { type: "SWIGGY_MCP_AUTH_SUCCESS" },
              window.location.origin
            );
          }
        } catch {
          // ignore cross-window postMessage errors
        }
      } catch (err) {
        if (!active) return;
        setStatus("error");
        setMessage(
          err instanceof Error
            ? err.message
            : "Token exchange failed. Close this tab and click 'Launch Swiggy OAuth' again."
        );
      }
    }

    completeExchange();
    return () => {
      active = false;
    };
  }, []);

  return (
    <main className="min-h-screen flex items-center justify-center bg-swiggy-cream p-4">
      <div className="w-full max-w-md rounded-3xl border border-swiggy-border bg-white p-7 text-center shadow-xl">
        <div className="mx-auto mb-4 flex items-center justify-center gap-2.5">
          <SwiggyMark className="h-10 w-10" />
          <div className="text-left">
            <div className="font-display text-base font-extrabold text-swiggy-ink">
              Swiggy Campus Mode
            </div>
            <div className="font-mono text-[10px] text-swiggy-ink-muted">
              OAuth 2.1 + PKCE Loopback Callback
            </div>
          </div>
        </div>

        {status === "loading" && (
          <div className="space-y-3 py-4">
            <Loader2 className="mx-auto h-9 w-9 animate-spin text-swiggy-orange" />
            <h1 className="font-display text-lg font-extrabold text-swiggy-ink">
              Connecting Swiggy MCP…
            </h1>
            <p className="text-xs text-swiggy-ink-muted leading-relaxed">{message}</p>
          </div>
        )}

        {status === "success" && (
          <div className="space-y-4 py-2">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-100 text-swiggy-green">
              <CheckCircle2 className="h-7 w-7" />
            </div>
            <div>
              <h1 className="font-display text-xl font-extrabold text-swiggy-orange">
                Swiggy MCP Connected!
              </h1>
              <p className="mt-1.5 text-xs text-swiggy-ink-muted leading-relaxed">
                {message}
              </p>
            </div>
            <div className="flex items-start gap-2 rounded-2xl border border-emerald-200 bg-emerald-50/80 p-3 text-left text-[11px] text-emerald-900">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-swiggy-green" />
              <span>
                <strong>COD Safeguard Active:</strong>{" "}
                <code className="font-mono">place_food_order</code>,{" "}
                <code className="font-mono">checkout</code>, and{" "}
                <code className="font-mono">confirm_order</code> remain hard-blocked.
              </span>
            </div>
            <div className="flex flex-col gap-2 pt-1">
              <Link
                href="/"
                className="inline-flex w-full items-center justify-center rounded-xl bg-swiggy-orange px-4 py-2.5 font-display text-xs font-extrabold text-white shadow-orange-glow hover:bg-swiggy-orange-dark"
              >
                Return to Swiggy Campus Mode
              </Link>
              <p className="text-[11px] text-swiggy-ink-muted">
                You can also close this tab — your Campus Mode window has already synced automatically.
              </p>
            </div>
          </div>
        )}

        {status === "error" && (
          <div className="space-y-4 py-2">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-red-100 text-red-600">
              <ShieldAlert className="h-7 w-7" />
            </div>
            <div>
              <h1 className="font-display text-lg font-extrabold text-red-700">
                Swiggy OAuth Needs a Fresh Session
              </h1>
              <p className="mt-1.5 text-xs text-swiggy-ink-muted leading-relaxed">
                {message}
              </p>
            </div>
            <Link
              href="/"
              className="inline-flex w-full items-center justify-center rounded-xl bg-swiggy-ink px-4 py-2.5 font-display text-xs font-extrabold text-white hover:bg-swiggy-orange"
            >
              Back to Campus Mode &amp; Retry
            </Link>
          </div>
        )}
      </div>
    </main>
  );
}

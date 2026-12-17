"use client";

import { useEffect, useState } from "react";
import type { Payout, Platform, ClipStatus, Clip } from "@/lib/types";
import { useLive } from "./live";

export const EXPLORER = "https://pudge.explorer.nervos.org/transaction/";

export const usd = (n: number, digits = 2) =>
  "$" + n.toLocaleString("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits });
export const num = (n: number) => n.toLocaleString("en-US");

export function timeAgo(t: number, now: number) {
  if (!now) return "just now";
  const s = Math.max(0, Math.round((now - t) / 1000));
  if (s < 60) return `${s}s ago`;
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return `${Math.floor(s / 86400)}d ago`;
}

// Ticks every second so "3s ago" stays fresh between polls.
export function useNow(serverNow?: number) {
  // starts at 0 (no clock during prerender), then ticks every second on the client
  const [now, setNow] = useState(0);
  useEffect(() => {
    setNow(Date.now());
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  const { state } = useLive();
  return state?.mode === "replay" ? serverNow ?? state.now : now;
}

export function LiveDot({ className = "" }: { className?: string }) {
  return <span className={`inline-block w-2 h-2 rounded-full bg-success animate-pulse ${className}`} aria-hidden="true" />;
}

export function Money({ usdValue, ckb, size = "md" }: { usdValue: number; ckb?: number; size?: "sm" | "md" | "lg" | "xl" }) {
  const cls = {
    sm: "text-sm font-semibold",
    md: "text-base font-semibold",
    lg: "font-display text-3xl font-bold",
    xl: "font-display text-5xl md:text-6xl font-bold tracking-tight",
  }[size];
  return (
    <span className="inline-flex flex-col">
      <span className={`${cls} text-primary tabular`}>{usd(usdValue)}</span>
      {ckb !== undefined && <span className="text-xs text-on-surface-variant tabular">≈ {num(Math.round(ckb))} CKB</span>}
    </span>
  );
}

export function PlatformIcon({ p, size = 16 }: { p: Platform; size?: number }) {
  const common = { width: size, height: size, viewBox: "0 0 24 24", "aria-label": p, role: "img" as const };
  if (p === "youtube")
    return (
      <svg {...common}>
        <rect x="1.5" y="5" width="21" height="14" rx="4" fill="#FF0033" />
        <path d="M10 9.2v5.6l5-2.8-5-2.8z" fill="#fff" />
      </svg>
    );
  if (p === "tiktok")
    return (
      <svg {...common}>
        <path d="M14.5 3h2.7c.2 1.9 1.6 3.4 3.5 3.6v2.8c-1.3 0-2.5-.4-3.5-1.1v6.2a5.6 5.6 0 1 1-5.6-5.6c.3 0 .6 0 .9.1v2.9a2.8 2.8 0 1 0 2 2.7V3z" fill="#F3EFF7" />
      </svg>
    );
  if (p === "instagram")
    return (
      <svg {...common}>
        <rect x="3" y="3" width="18" height="18" rx="5.5" fill="none" stroke="#E1306C" strokeWidth="2" />
        <circle cx="12" cy="12" r="4" fill="none" stroke="#E1306C" strokeWidth="2" />
        <circle cx="17.3" cy="6.7" r="1.2" fill="#E1306C" />
      </svg>
    );
  return (
    <svg {...common}>
      <path d="M4 4h4.3l4.2 5.8L17.4 4H20l-6.3 7.4L20.5 20h-4.3l-4.6-6.2L6.2 20H3.6l6.8-7.9L4 4z" fill="#F3EFF7" />
    </svg>
  );
}

const statusStyle: Record<ClipStatus, [string, string]> = {
  live: ["Live", "bg-success-container text-on-success-container"],
  capped: ["Capped", "bg-surface-container-high text-on-surface-variant"],
  review: ["Under review", "bg-warning-container text-on-warning-container"],
  paused: ["Paused", "bg-error-container text-on-error-container"],
  budget_out: ["Budget used", "bg-surface-container-high text-on-surface-variant"],
};

export function StatusChip({ s }: { s: ClipStatus }) {
  const [label, cls] = statusStyle[s];
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold ${cls}`}>
      {s === "live" && <LiveDot />}
      {label}
    </span>
  );
}

export function ProgressRing({ value, max = 100, size = 44 }: { value: number; max?: number; size?: number }) {
  const r = (size - 6) / 2;
  const c = 2 * Math.PI * r;
  const pct = Math.min(1, value / max);
  return (
    <span className="relative inline-flex items-center justify-center" style={{ width: size, height: size }} title={`${value}/${max} views to next payout`}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} stroke="#26262F" strokeWidth="4" fill="none" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke="#C6FF3D"
          strokeWidth="4"
          fill="none"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - pct)}
          style={{ transition: "stroke-dashoffset 600ms ease-out" }}
        />
      </svg>
      <span className="absolute text-[10px] font-semibold tabular text-on-surface">{value}</span>
    </span>
  );
}

export function Sparkline({ points, width = 120, height = 32 }: { points: { t: number; v: number }[]; width?: number; height?: number }) {
  if (points.length < 2) return <svg width={width} height={height} />;
  const xs = points.map((p) => p.t);
  const ys = points.map((p) => p.v);
  const [x0, x1] = [Math.min(...xs), Math.max(...xs)];
  const [y0, y1] = [Math.min(...ys), Math.max(...ys)];
  const d = points
    .map((p, i) => {
      const x = x1 === x0 ? 0 : ((p.t - x0) / (x1 - x0)) * width;
      const y = y1 === y0 ? height / 2 : height - ((p.v - y0) / (y1 - y0)) * (height - 4) - 2;
      return `${i ? "L" : "M"}${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");
  return (
    <svg width={width} height={height} aria-hidden="true">
      <path d={d} fill="none" stroke="#7C5CFF" strokeWidth="2" strokeLinejoin="round" />
    </svg>
  );
}

export function PayoutFeed({
  payouts,
  clips,
  limit = 12,
  title = "Live payouts",
}: {
  payouts: Payout[];
  clips: Clip[];
  limit?: number;
  title?: string;
}) {
  const now = useNow();
  const [open, setOpen] = useState<string | null>(null);
  const rows = [...payouts].reverse().slice(0, limit);
  const ok = payouts.filter((p) => p.status === "Success");
  const avg = ok.length ? ok.slice(-50).reduce((a, p) => a + p.settleMs, 0) / Math.min(50, ok.length) : 0;
  return (
    <div className="card p-4 flex flex-col gap-2">
      <div className="flex items-center justify-between pb-2 border-b border-outline-variant">
        <div className="flex items-center gap-2">
          <LiveDot />
          <span className="font-display font-semibold">{title}</span>
        </div>
        {avg > 0 && <span className="text-xs text-on-surface-variant tabular">{(avg / 1000).toFixed(1)}s avg settle</span>}
      </div>
      {rows.length === 0 && <p className="text-sm text-on-surface-variant py-6 text-center">No payouts yet. They appear here the moment a clip crosses the next 100 views.</p>}
      {rows.map((p) => {
        const clip = clips.find((c) => c.id === p.clipId);
        const isOpen = open === p.id;
        return (
          <button
            key={p.id}
            onClick={() => setOpen(isOpen ? null : p.id)}
            className="text-left bg-surface-container-low border border-outline-variant rounded-md p-3 animate-row-in hover:border-outline transition-colors"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex flex-col gap-0.5 min-w-0">
                <span className={`text-sm font-semibold tabular ${p.status === "Success" ? "text-primary" : "text-error"}`}>
                  {p.status === "Success" ? "+" : ""}
                  {usd(p.amountUsd)} · {num(p.toViews - p.fromViews)} views
                </span>
                <span className="text-xs text-on-surface-variant tabular truncate">
                  {clip ? `@${clip.clipper} · ` : ""}
                  {num(p.fromViews)} → {num(p.toViews)} · ≈ {num(Math.round(p.amountCkb))} CKB · {timeAgo(p.createdAt, now)}
                </span>
              </div>
              {p.status === "Success" ? (
                <span className="text-xs font-semibold text-on-success-container bg-success-container px-2 py-0.5 rounded-full shrink-0">Paid ✓</span>
              ) : (
                <span className="text-xs font-semibold text-on-error-container bg-error-container px-2 py-0.5 rounded-full shrink-0">{p.status === "Inflight" ? "Sending" : "Retrying"}</span>
              )}
            </div>
            {isOpen && (
              <div className="mt-3 pt-3 border-t border-outline-variant grid gap-1 text-xs text-on-surface-variant font-mono break-all">
                <span>Network: Fiber (CKB testnet)</span>
                <span>Payment ID: {p.paymentHash || "—"}</span>
                <span>Settled in: {(p.settleMs / 1000).toFixed(2)}s · Fee: {p.feeShannons} shannons</span>
                {p.error && <span className="text-error">Error: {p.error}</span>}
              </div>
            )}
          </button>
        );
      })}
    </div>
  );
}

export function ModeBanner() {
  const { state } = useLive();
  if (!state) return null;
  if (state.mode === "replay")
    return (
      <div className="bg-secondary-container text-on-secondary-container text-xs md:text-sm">
        <div className="max-w-[1360px] mx-auto px-6 py-2">
          Hosted demo: you&apos;re viewing a recorded live run (real Fiber testnet payments, real payment IDs). Payouts run from the brand&apos;s own Fiber node, so new
          campaigns and clips work in the local build — see the README and demo video.
        </div>
      </div>
    );
  const off = state.nodes && (!state.nodes.brand.online || !state.nodes.clipper.online);
  const stale = state.engine.lastTickAt && Date.now() - state.engine.lastTickAt > 90_000;
  if (!off && !stale) return null;
  return (
    <div className="bg-warning-container text-on-warning-container text-sm">
      <div className="max-w-[1360px] mx-auto px-6 py-2">
        {off ? "A Fiber node is offline: payouts are paused until it reconnects." : "Payout engine is not running: start it with `npm run engine`."}
      </div>
    </div>
  );
}

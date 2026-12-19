"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import type { Platform, ClipStatus } from "@/lib/types";
import type { PublicPayout } from "@/lib/state";
import { useLive } from "./live";

export const EXPLORER = "https://pudge.explorer.nervos.org/transaction/";

export const usd = (n: number, digits = 2) =>
  "$" + n.toLocaleString("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits });
export const num = (n: number) => Math.round(n).toLocaleString("en-US");
export const compact = (n: number) => Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 }).format(n);

export function timeAgo(t: number, now: number) {
  if (!now) return "just now";
  const s = Math.max(0, Math.round((now - t) / 1000));
  if (s < 60) return `${s}s ago`;
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return `${Math.floor(s / 86400)}d ago`;
}

// Starts at 0 (no clock during prerender), then ticks every second on the client.
export function useNow() {
  const [now, setNow] = useState(0);
  useEffect(() => {
    setNow(Date.now());
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  return now;
}

export function Page({ children, narrow }: { children: ReactNode; narrow?: boolean }) {
  return <div className={`${narrow ? "max-w-3xl" : "max-w-[1320px]"} mx-auto px-5 md:px-8 py-10 flex flex-col gap-6`}>{children}</div>;
}

export function PageTitle({ title, sub, right }: { title: ReactNode; sub?: ReactNode; right?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="font-display text-[30px] md:text-[36px] font-bold leading-tight">{title}</h1>
        {sub && <p className="text-on-surface-variant text-sm mt-1">{sub}</p>}
      </div>
      {right}
    </div>
  );
}

export function LiveDot({ className = "" }: { className?: string }) {
  return (
    <span className={`relative inline-flex w-2 h-2 ${className}`} aria-hidden="true">
      <span className="absolute inset-0 rounded-full bg-money opacity-60 animate-ping" />
      <span className="relative inline-block w-2 h-2 rounded-full bg-money" />
    </span>
  );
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
      <span className={`${cls} text-money tabular`}>{usd(usdValue)}</span>
      {ckb !== undefined && <span className="text-xs text-on-surface-variant tabular">≈ {num(ckb)} CKB</span>}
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
        <path d="M14.5 3h2.7c.2 1.9 1.6 3.4 3.5 3.6v2.8c-1.3 0-2.5-.4-3.5-1.1v6.2a5.6 5.6 0 1 1-5.6-5.6c.3 0 .6 0 .9.1v2.9a2.8 2.8 0 1 0 2 2.7V3z" fill="#F4F2FF" />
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
      <path d="M4 4h4.3l4.2 5.8L17.4 4H20l-6.3 7.4L20.5 20h-4.3l-4.6-6.2L6.2 20H3.6l6.8-7.9L4 4z" fill="#F4F2FF" />
    </svg>
  );
}

const statusStyle: Record<ClipStatus, [string, string]> = {
  pending: ["Starting", "bg-primary-container text-on-primary-container"],
  live: ["Live", "bg-money-container text-on-money-container"],
  capped: ["Capped", "bg-surface-container-high text-on-surface-variant"],
  review: ["Awaiting views", "bg-warning-container text-on-warning-container"],
  paused: ["Paused", "bg-error-container text-on-error-container"],
  budget_out: ["Budget used", "bg-surface-container-high text-on-surface-variant"],
};

export function StatusChip({ s }: { s: ClipStatus }) {
  const [label, cls] = statusStyle[s] ?? ["—", ""];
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
    <span className="relative inline-flex items-center justify-center shrink-0" style={{ width: size, height: size }} title={`${value}/${max} views to next payout`}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} stroke="#24243A" strokeWidth="4" fill="none" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke="#34F5A4"
          strokeWidth="4"
          fill="none"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - pct)}
          style={{ transition: "stroke-dashoffset 600ms ease-out" }}
        />
      </svg>
      <span className="absolute text-[10px] font-semibold tabular">{value}</span>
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
      <path d={d} fill="none" stroke="#A78BFA" strokeWidth="2" strokeLinejoin="round" />
    </svg>
  );
}

export function PayoutFeed({ payouts, limit = 12, title = "Live payouts", showClipper = true }: { payouts: PublicPayout[]; limit?: number; title?: string; showClipper?: boolean }) {
  const now = useNow();
  const [open, setOpen] = useState<string | null>(null);
  const rows = payouts.slice(0, limit);
  const ok = payouts.filter((p) => p.status === "Success");
  const avg = ok.length ? ok.reduce((a, p) => a + p.settleMs, 0) / ok.length : 0;
  return (
    <div className="card p-4 flex flex-col gap-2">
      <div className="flex items-center justify-between pb-2 border-b border-outline-variant">
        <div className="flex items-center gap-2">
          <LiveDot />
          <span className="font-display font-semibold">{title}</span>
        </div>
        {avg > 0 && <span className="text-xs text-on-surface-variant tabular">{(avg / 1000).toFixed(2)}s avg settle</span>}
      </div>
      {rows.length === 0 && <p className="text-sm text-on-surface-variant py-6 text-center">No payouts yet. They appear here the moment a clip crosses its next 100 views.</p>}
      {rows.map((p) => {
        const isOpen = open === p.id;
        return (
          <button
            key={p.id}
            onClick={() => setOpen(isOpen ? null : p.id)}
            className="text-left bg-surface-container-low border border-outline-variant rounded-md p-3 animate-row-in hover:border-outline transition-colors"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex flex-col gap-0.5 min-w-0">
                <span className={`text-sm font-semibold tabular ${p.status === "Success" ? "text-money" : "text-error"}`}>
                  {p.status === "Success" ? "+" : ""}
                  {usd(p.amountUsd)} · {num(p.toViews - p.fromViews)} views
                </span>
                <span className="text-xs text-on-surface-variant tabular truncate">
                  {showClipper ? `@${p.clipper} · ` : ""}
                  {num(p.fromViews)} → {num(p.toViews)} · ≈ {num(p.amountCkb)} CKB · {timeAgo(p.createdAt, now)}
                </span>
              </div>
              {p.status === "Success" ? (
                <span className="text-xs font-semibold text-on-money-container bg-money-container px-2 py-0.5 rounded-full shrink-0">Paid ✓</span>
              ) : (
                <span className="text-xs font-semibold text-on-error-container bg-error-container px-2 py-0.5 rounded-full shrink-0">Retrying</span>
              )}
            </div>
            {isOpen && (
              <div className="mt-3 pt-3 border-t border-outline-variant grid gap-1 text-xs text-on-surface-variant font-mono break-all">
                <span>Network: Fiber (CKB testnet)</span>
                <span>Payment ID: {p.paymentHash || "—"}</span>
                <span>
                  Settled in: {(p.settleMs / 1000).toFixed(2)}s · Fee: {p.feeShannons} shannons
                </span>
              </div>
            )}
          </button>
        );
      })}
    </div>
  );
}

// Shown only when payouts can't run (Fiber nodes or payout engine down).
export function StatusBanner() {
  const { state } = useLive();
  // Server clock, not the visitor's: a device with a skewed clock must not see a false "paused" banner.
  const now = state?.now;
  if (!state || !now) return null;
  const nodesOk = state.nodes && state.nodes.brand.online && now - state.nodes.at < 3 * 60_000;
  const engineOk = state.engine && now - state.engine.lastTickAt < 3 * 60_000;
  if (nodesOk && engineOk) return null;
  return (
    <div className="bg-warning-container text-on-warning-container text-sm">
      <div className="max-w-[1320px] mx-auto px-5 md:px-8 py-2">Payouts are paused for a moment while the payment service reconnects. Your views are still counted.</div>
    </div>
  );
}

export function SignInGate({ children, what }: { children: ReactNode; what: string }) {
  const { me } = useLive();
  if (!me) return <p className="text-on-surface-variant">Loading…</p>;
  if (!me.user)
    return (
      <div className="card p-10 text-center flex flex-col items-center gap-4">
        <p className="font-display text-2xl font-bold">Sign in to {what}</p>
        <p className="text-sm text-on-surface-variant max-w-md">Use your Google account or a CKB wallet. Your earnings, clips and payout wallet are tied to your account.</p>
        <Link href="/signin" className="btn-primary">
          Sign in
        </Link>
      </div>
    );
  return <>{children}</>;
}

export function Avatar({ name, src, size = 32 }: { name: string; src?: string | null; size?: number }) {
  if (src)
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={src} alt="" width={size} height={size} className="rounded-full object-cover" style={{ width: size, height: size }} referrerPolicy="no-referrer" />;
  return (
    <span className="rounded-full gradient-bg inline-flex items-center justify-center font-semibold text-white" style={{ width: size, height: size, fontSize: size * 0.42 }}>
      {(name || "?").replace(/^@/, "").slice(0, 1).toUpperCase()}
    </span>
  );
}

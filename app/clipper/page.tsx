"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useLive } from "@/components/live";
import { useClipperId } from "@/components/clipper-id";
import { LiveDot, Money, PayoutFeed, PlatformIcon, ProgressRing, Sparkline, StatusChip, num, usd, useNow } from "@/components/ui";

export default function ClipperDashboard() {
  const { state } = useLive();
  const demoPubkey = state?.nodes?.clipper?.online ? state.nodes.clipper.pubkey : undefined;
  const [me] = useClipperId(demoPubkey);
  const [showAll, setShowAll] = useState(false);
  const now = useNow();

  const mine = useMemo(() => {
    if (!state) return [];
    const h = me.handle.replace(/^@/, "").toLowerCase();
    return showAll || !h ? state.clips : state.clips.filter((c) => c.clipper.toLowerCase() === h);
  }, [state, me.handle, showAll]);
  const ids = new Set(mine.map((c) => c.id));
  const pays = (state?.payouts ?? []).filter((p) => ids.has(p.clipId));
  const okPays = pays.filter((p) => p.status === "Success");
  const dayStart = now ? new Date(now).setHours(0, 0, 0, 0) : Infinity;
  const today = okPays.filter((p) => p.createdAt >= dayStart);
  const total = mine.reduce((a, c) => a + c.earnedUsd, 0);
  const ckbUsd = state?.ckbUsd || 0.0013;
  const wallet = state?.nodes?.clipper?.online ? state.nodes.clipper : null;

  if (!state) return <div className="max-w-[1360px] mx-auto px-6 py-10 text-on-surface-variant">Loading…</div>;

  return (
    <div className="max-w-[1360px] mx-auto px-6 py-10 flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm text-on-surface-variant flex items-center gap-2">
            <LiveDot /> {me.handle && !showAll ? `@${me.handle.replace(/^@/, "")}` : "All clippers"} · live earnings
          </p>
          <Money usdValue={today.length ? today.reduce((a, p) => a + p.amountUsd, 0) : total} ckb={(today.length ? today.reduce((a, p) => a + p.amountCkb, 0) : total / ckbUsd)} size="xl" />
          <p className="text-sm text-on-surface-variant mt-1">{today.length ? "earned today" : "earned in total"}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <span className="card !rounded-full px-3 py-1.5 text-xs font-semibold tabular">⚡ {num(today.length || okPays.length)} payouts {today.length ? "today" : ""}</span>
          <span className="card !rounded-full px-3 py-1.5 text-xs font-semibold tabular">views → money: ~{state.stats.avgViewsToMoneyS}s</span>
          <span className="card !rounded-full px-3 py-1.5 text-xs font-semibold tabular">{usd(total)} all time</span>
          {me.handle && (
            <button onClick={() => setShowAll(!showAll)} className="btn-secondary !py-1.5 !text-xs">
              {showAll ? "Only my clips" : "Show all clippers"}
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-bold">My clips</h2>
            <Link href="/campaigns" className="text-sm text-secondary">
              + Add a clip
            </Link>
          </div>
          {mine.length === 0 && (
            <div className="card p-8 text-center text-on-surface-variant">
              No clips yet.{" "}
              <Link href="/campaigns" className="text-secondary underline">
                Join a campaign
              </Link>
              .
            </div>
          )}
          {[...mine]
            .sort((a, b) => b.createdAt - a.createdAt)
            .map((c) => {
              const camp = state.campaigns.find((x) => x.id === c.campaignId);
              const step = camp?.stepViews ?? 100;
              const counted = Math.max(0, c.lastViews - c.baselineViews);
              return (
                <div key={c.id} className="card p-3 flex items-center gap-4">
                  <a href={c.url} target="_blank" rel="noreferrer" className="w-14 h-20 rounded-md overflow-hidden bg-surface-container-low shrink-0 border border-outline-variant">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {c.thumbnail && <img src={c.thumbnail} alt="" className="w-full h-full object-cover" />}
                  </a>
                  <div className="flex-1 min-w-0 flex flex-col gap-1">
                    <div className="flex items-center gap-2">
                      <PlatformIcon p={c.platform} />
                      <span className="font-semibold truncate">{c.title}</span>
                    </div>
                    <span className="text-xs text-on-surface-variant truncate">
                      {camp?.name} · @{c.clipper}
                    </span>
                    <div className="flex items-center gap-3 text-sm tabular">
                      <span>
                        <span className="text-on-surface-variant text-xs">views </span>
                        {num(c.lastViews)}
                      </span>
                      <span className="text-on-surface-variant text-xs">+{num(counted)} counted</span>
                    </div>
                  </div>
                  <div className="hidden sm:block">
                    <Sparkline points={c.viewHistory.slice(-60)} />
                  </div>
                  <ProgressRing value={counted % step} max={step} />
                  <div className="flex flex-col items-end gap-1 w-28">
                    <span className="font-display font-bold text-primary tabular">{usd(c.earnedUsd)}</span>
                    <StatusChip s={c.status} />
                  </div>
                </div>
              );
            })}
        </div>

        <div className="lg:col-span-4 flex flex-col gap-4">
          <div className="card p-4 flex flex-col gap-2">
            <span className="label !mb-0">Wallet (Fiber)</span>
            {wallet ? (
              <>
                <Money usdValue={wallet.localCkb * ckbUsd} ckb={wallet.localCkb} size="lg" />
                <p className="text-xs text-on-surface-variant">
                  Live balance of the receiving Fiber node · {wallet.channels} channel{wallet.channels === 1 ? "" : "s"}. Paid in seconds, anywhere: no bank or Stripe account
                  needed.
                </p>
                <p className="text-[11px] font-mono text-on-surface-variant break-all">{wallet.pubkey}</p>
              </>
            ) : (
              <p className="text-sm text-on-surface-variant">Wallet offline.</p>
            )}
          </div>
          <PayoutFeed payouts={pays} clips={state.clips} limit={14} />
        </div>
      </div>
    </div>
  );
}

"use client";

import Link from "next/link";
import { useLive } from "@/components/live";
import { Money, Page, PayoutFeed, PlatformIcon, ProgressRing, SignInGate, Sparkline, StatusChip, num, usd } from "@/components/ui";

export default function Dashboard() {
  const { me, state } = useLive();
  const t = me?.totals;
  const clips = me?.clips ?? [];
  const live = clips.filter((c) => c.status === "live").length;
  const ckbUsd = me?.ckbUsd ?? 0.0013;
  const stepOf = (campaignId: string) => state?.campaigns.find((c) => c.id === campaignId)?.stepViews ?? 100;

  return (
    <Page>
      <SignInGate what="see your earnings">
        {me?.user && (
          <>
            {!me.user.handle && (
              <div className="card p-4 flex flex-wrap items-center justify-between gap-3 !border-primary">
                <span className="text-sm">Pick a clipper handle before you submit clips.</span>
                <Link href="/settings?welcome=1" className="btn-primary !py-2">
                  Set up profile
                </Link>
              </div>
            )}
            <div className="grid gap-4 lg:grid-cols-12">
              <div className="lg:col-span-5 card p-6 flex flex-col gap-2 relative overflow-hidden">
                <div className="absolute -right-16 -top-16 w-56 h-56 rounded-full gradient-bg opacity-20 blur-3xl" />
                <span className="label">Earned today</span>
                <Money usdValue={t?.todayUsd ?? 0} size="xl" />
                <p className="text-sm text-on-surface-variant tabular">
                  {usd(t?.totalUsd ?? 0)} all time · {num(t?.payouts ?? 0)} payouts
                </p>
              </div>
              <div className="lg:col-span-7 grid grid-cols-2 md:grid-cols-4 gap-4">
                {[
                  ["Payouts today", num(t?.payoutsToday ?? 0)],
                  ["Live clips", num(live)],
                  ["Clips", num(clips.length)],
                  ["Avg settle", state ? `${(state.stats.avgSettleMs / 1000).toFixed(2)}s` : "—"],
                ].map(([k, v]) => (
                  <div key={k} className="card p-4 flex flex-col justify-between">
                    <span className="label">{k}</span>
                    <span className="font-display text-2xl font-bold tabular">{v}</span>
                  </div>
                ))}
                <div className="col-span-2 md:col-span-4 card p-4 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <span className="label">{me.user.payoutMode === "own" ? "Paid to your own Fiber node" : "Tikly Wallet balance"}</span>
                    {me.user.payoutMode === "own" ? (
                      <p className="font-mono text-xs break-all text-on-surface-variant">{me.user.payoutPubkey}</p>
                    ) : (
                      <Money usdValue={t?.walletUsd ?? 0} ckb={t?.walletCkb ?? (t?.walletUsd ?? 0) / ckbUsd} size="md" />
                    )}
                  </div>
                  <div className="flex gap-2">
                    <Link href="/settings" className="btn-secondary !py-2 !text-xs">
                      Payout settings
                    </Link>
                    <button className="btn-secondary !py-2 !text-xs" disabled title="Withdrawals to your own Fiber node open with mainnet">
                      Withdraw (soon)
                    </button>
                  </div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-8 flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-xl font-bold">My clips</h2>
                  <Link href="/campaigns" className="btn-primary !py-2 !text-xs">
                    + Submit a clip
                  </Link>
                </div>
                {clips.length === 0 && (
                  <div className="card p-10 text-center flex flex-col items-center gap-3">
                    <p className="font-display text-xl font-bold">No clips yet</p>
                    <p className="text-sm text-on-surface-variant max-w-sm">Pick a campaign, post your clip on TikTok, YouTube, Instagram or X, and paste the link. Payouts start at your first 100 views.</p>
                    <Link href="/campaigns" className="btn-primary">
                      Browse campaigns
                    </Link>
                  </div>
                )}
                {clips.map((c) => {
                  const step = stepOf(c.campaignId);
                  const counted = c.baselineViews === null ? 0 : Math.max(0, c.lastViews - c.baselineViews);
                  const camp = state?.campaigns.find((x) => x.id === c.campaignId);
                  return (
                    <div key={c.id} className="card p-3 flex items-center gap-4">
                      <a href={c.url} target="_blank" rel="noreferrer" className="w-14 h-20 rounded-md overflow-hidden bg-surface-container-low shrink-0 border border-outline-variant">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        {c.thumbnail && <img src={c.thumbnail} alt="" className="w-full h-full object-cover" />}
                      </a>
                      <div className="flex-1 min-w-0 flex flex-col gap-1">
                        <div className="flex items-center gap-2 min-w-0">
                          <PlatformIcon p={c.platform} />
                          <span className="font-semibold truncate">{c.title}</span>
                        </div>
                        <Link href={`/campaigns/${c.campaignId}`} className="text-xs text-on-surface-variant truncate hover:text-on-surface">
                          {camp?.name ?? "Campaign"}
                        </Link>
                        <div className="flex items-center gap-3 text-sm tabular">
                          <span>
                            <span className="text-on-surface-variant text-xs">views </span>
                            {num(c.lastViews)}
                          </span>
                          <span className="text-on-surface-variant text-xs">+{num(counted)} paid for</span>
                        </div>
                      </div>
                      <div className="hidden md:block">
                        <Sparkline points={c.viewHistory.slice(-60)} />
                      </div>
                      <ProgressRing value={counted % step} max={step} />
                      <div className="flex flex-col items-end gap-1 w-28">
                        <span className="font-display font-bold text-money tabular">{usd(c.earnedUsd)}</span>
                        <StatusChip s={c.status} />
                      </div>
                    </div>
                  );
                })}
              </div>
              <div className="lg:col-span-4">
                <PayoutFeed payouts={me.payouts ?? []} title="My payouts" showClipper={false} limit={15} />
              </div>
            </div>
          </>
        )}
      </SignInGate>
    </Page>
  );
}

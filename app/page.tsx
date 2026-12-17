"use client";

import Link from "next/link";
import { useLive } from "@/components/live";
import { LiveDot, PayoutFeed, num, usd } from "@/components/ui";

export default function Landing() {
  const { state } = useLive();
  const live = state?.clips.find((c) => c.status === "live") ?? state?.clips[0];
  const camp = live && state?.campaigns.find((c) => c.id === live.campaignId);
  const step = camp?.stepViews ?? 100;
  const into = live ? Math.max(0, live.lastViews - live.baselineViews) % step : 63;

  return (
    <>
      <section className="max-w-[1360px] mx-auto px-6 py-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        <div className="lg:col-span-6 flex flex-col gap-6">
          <div className="inline-flex items-center gap-2 self-start bg-surface-container border border-outline-variant rounded-full px-3.5 py-1.5">
            <LiveDot />
            <span className="text-xs font-semibold text-on-surface-variant">payouts sent in the last hour:</span>
            <span className="font-display font-semibold text-primary tabular">{state ? num(state.stats.payoutsLastHour) : "—"}</span>
          </div>
          <h1 className="font-display text-[32px] leading-[38px] md:text-[56px] md:leading-[62px] font-bold tracking-tight text-balance">
            Every 100 views, paid. While your clip is still going viral.
          </h1>
          <p className="text-base text-on-surface-variant max-w-prose text-pretty">
            Brands lock campaign budgets upfront. Clippers post short clips on TikTok, YouTube Shorts, Instagram Reels and X, and get paid automatically every 100 views,
            in seconds, in any country. No bank account, no Stripe, no waiting for the campaign to end.
          </p>
          <div className="card p-4 flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-col gap-1">
              <span className="label !mb-0">Standard rate</span>
              <span className="font-display text-xl font-bold tabular">$2.00 / 1K views</span>
            </div>
            <span className="text-primary text-2xl" aria-hidden="true">→</span>
            <div className="flex flex-col gap-1">
              <span className="label !mb-0">Paid in real time</span>
              <span className="font-display text-xl font-bold text-primary tabular">$0.20 every 100 views</span>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <Link href="/campaigns" className="btn-primary !px-6 !py-3.5">
              Start clipping →
            </Link>
            <Link href="/brand/new" className="btn-secondary !px-6 !py-3.5">
              Launch a campaign
            </Link>
          </div>
        </div>

        <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-12 gap-4 items-start">
          <div className="sm:col-span-6 card !rounded-xl p-4 flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-success-container text-on-success-container text-xs font-semibold">
                <LiveDot /> Live clip
              </span>
              <span className="text-xs text-on-surface-variant truncate max-w-[60%]">{live ? `@${live.clipper}` : "TikTok"}</span>
            </div>
            <div className="relative rounded-lg overflow-hidden border border-outline-variant aspect-[9/14] bg-surface-container-low">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={live?.thumbnail || "/hero-clip.png"} alt={live?.title || "Viral podcast clip"} className="w-full h-full object-cover" />
              <div className="absolute inset-x-0 bottom-0 bg-surface/90 p-4 border-t border-outline-variant flex flex-col gap-1">
                <span className="text-xs text-on-surface-variant">Views climbing</span>
                <span className="font-display text-[28px] font-bold tabular">{num(live?.lastViews ?? 48963)}</span>
                <div className="flex items-center justify-between text-xs tabular">
                  <span className="text-primary font-semibold">Next payout in {step - into} views</span>
                  <span className="text-on-surface-variant">
                    {into}/{step}
                  </span>
                </div>
                <div className="w-full h-1.5 bg-surface-container-high rounded-full overflow-hidden">
                  <div className="h-full bg-primary rounded-full transition-all duration-500" style={{ width: `${(into / step) * 100}%` }} />
                </div>
              </div>
            </div>
          </div>
          <div className="sm:col-span-6">
            <PayoutFeed payouts={state?.payouts ?? []} clips={state?.clips ?? []} limit={6} />
          </div>
        </div>
      </section>

      <section className="max-w-[1360px] mx-auto px-6 py-12 border-t border-outline-variant">
        <h2 className="font-display text-[28px] font-bold mb-6">How it works</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            ["🔒", "Brand locks budget", "Brands fund a campaign from their own wallet. The funding is visible on the CKB blockchain, so clippers know the payout pool is real."],
            ["✂️", "You post your clip", "Cut the best moments, upload to TikTok, YouTube Shorts, Instagram Reels or X, and paste your link into Tikly."],
            ["⚡", "Get paid every 100 views", "Views are checked continuously. Every 100 new views triggers a payout straight to your wallet, settled in under a second."],
          ].map(([icon, t, d]) => (
            <article key={t} className="card p-6 flex flex-col gap-4">
              <div className="w-10 h-10 rounded-md bg-surface-container-high border border-outline-variant flex items-center justify-center text-lg">{icon}</div>
              <h3 className="font-display font-semibold">{t}</h3>
              <p className="text-sm text-on-surface-variant">{d}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="max-w-[1360px] mx-auto px-6 pb-12">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="card p-6 flex flex-col gap-2">
            <span className="label">Other clipping platforms</span>
            <p className="font-display text-xl font-bold text-on-surface-variant">Paid after the campaign ends, weekly withdrawals, Stripe countries only</p>
          </div>
          <div className="card !border-primary p-6 flex flex-col gap-2">
            <span className="label !text-primary">Tikly</span>
            <p className="font-display text-xl font-bold">Paid every 100 views, in seconds, any country</p>
          </div>
        </div>
        {state && state.stats.payoutsTotal > 0 && (
          <p className="mt-6 text-sm text-on-surface-variant tabular">
            So far: {num(state.stats.payoutsTotal)} payouts · {usd(state.stats.paidUsdTotal)} paid to clippers · average settle time{" "}
            {(state.stats.avgSettleMs / 1000).toFixed(2)}s on Fiber Network.
          </p>
        )}
      </section>
    </>
  );
}

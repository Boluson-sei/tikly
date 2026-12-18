"use client";

import Link from "next/link";
import { CampaignCard } from "@/components/CampaignCard";
import { useLive } from "@/components/live";
import { Avatar, LiveDot, PlatformIcon, compact, num, timeAgo, usd, useNow } from "@/components/ui";
import type { Platform } from "@/lib/types";

const PLATFORMS: [Platform, string][] = [
  ["tiktok", "TikTok"],
  ["youtube", "YouTube Shorts"],
  ["instagram", "Instagram Reels"],
  ["x", "X"],
];

const FAQ = [
  ["How do I get paid?", "Sign in, pick a campaign, post your clip and paste the link. Every time your clip gains 100 views, the brand's wallet pays you over Fiber Network. Payouts land in seconds, there's no minimum and no waiting for the campaign to end."],
  ["Which countries are supported?", "All of them. Payouts go wallet to wallet over Fiber Network, so you don't need a bank account, PayPal or Stripe."],
  ["How are views counted?", "YouTube views are read automatically. TikTok, Instagram and X views are verified by the campaign's reviewer from the platform's own count. Only views after you join a campaign are paid."],
  ["Is the brand's budget real?", "Yes. Every campaign is backed by a funded Fiber payment channel, and its funding transaction on the CKB blockchain is linked on the campaign page."],
  ["What does Tikly cost?", "Clippers pay nothing. Brands pay a 5% platform fee on payouts — about half of what other clipping marketplaces charge."],
  ["What is Fiber Network?", "A payment-channel network on the CKB blockchain, like Lightning for Bitcoin. Payments settle off-chain in under a second for almost no fee, which is what makes paying every 100 views possible."],
];

export default function Landing() {
  const { state, me } = useLive();
  const now = useNow();
  const signedIn = !!me?.user;
  const feed = state?.payouts.filter((p) => p.status === "Success").slice(0, 4) ?? [];
  const featured = (state?.campaigns ?? []).slice(0, 3);
  const s = state?.stats;

  return (
    <>
      {/* HERO */}
      <section className="max-w-[1320px] mx-auto px-5 md:px-8 pt-14 pb-10 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
        <div className="lg:col-span-6 flex flex-col gap-6">
          <span className="chip self-start">
            <LiveDot /> {s ? `${num(s.payoutsLastHour)} payouts sent in the last hour` : "Payouts running live"}
          </span>
          <h1 className="font-display text-[40px] leading-[44px] md:text-[64px] md:leading-[66px] font-bold tracking-tight text-balance">
            Every 100 views, <span className="gradient-text">paid.</span>
          </h1>
          <p className="text-lg text-on-surface-variant max-w-xl text-pretty">
            Tikly is the clipping platform that pays while your clip is still going viral. Post on TikTok, YouTube Shorts, Instagram Reels or X and get paid every 100 views, in
            seconds, in any country. No bank, no Stripe, no waiting for the campaign to end.
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <Link href={signedIn ? "/campaigns" : "/signin?next=/campaigns"} className="btn-primary !px-6 !py-3.5 !text-base">
              Start clipping →
            </Link>
            <Link href={signedIn ? "/brand/new" : "/signin?next=/brand/new"} className="btn-secondary !px-6 !py-3.5 !text-base">
              Launch a campaign
            </Link>
          </div>
          <div className="flex flex-wrap gap-2">
            {PLATFORMS.map(([p, l]) => (
              <span key={p} className="chip">
                <PlatformIcon p={p} size={14} /> {l}
              </span>
            ))}
          </div>
        </div>

        <div className="lg:col-span-6 relative min-h-[460px] flex items-center justify-center">
          <div className="absolute w-[380px] h-[380px] rounded-full gradient-bg opacity-25 blur-[90px]" />
          <div className="relative w-[250px] h-[460px] rounded-[38px] border-[6px] border-surface-bright bg-surface-container-low overflow-hidden shadow-2xl">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/hero-clip.png" alt="A clip going viral" className="w-full h-full object-cover" />
            <div className="absolute inset-x-0 bottom-0 p-4 bg-gradient-to-t from-black/90 via-black/60 to-transparent flex flex-col gap-1">
              <span className="text-xs text-white/70">@your_clips · 0:42</span>
              <span className="font-display text-2xl font-bold tabular text-white">{s ? compact(s.payoutsTotal * 100) : "—"} views</span>
              <span className="text-xs font-semibold text-money">paid for, 100 at a time</span>
            </div>
          </div>
          <div className="absolute right-0 md:right-6 top-6 flex flex-col gap-2 w-[230px]">
            {feed.map((p, i) => (
              <div key={p.id} className="card !bg-surface-container/95 px-3 py-2 shadow-xl animate-row-in" style={{ opacity: 1 - i * 0.18 }}>
                <p className="text-sm font-semibold text-money tabular">+{usd(p.amountUsd)} · 100 views</p>
                <p className="text-[11px] text-on-surface-variant tabular truncate">
                  @{p.clipper} · settled in {(p.settleMs / 1000).toFixed(2)}s · {timeAgo(p.createdAt, now)}
                </p>
              </div>
            ))}
          </div>
          <div className="hidden xl:block absolute left-0 bottom-8 card !bg-surface-container/95 p-3 shadow-xl animate-float">
            <p className="label !mb-0">Standard rate</p>
            <p className="font-display font-bold tabular">$2.00 / 1K views</p>
            <p className="text-xs text-money font-semibold tabular">= $0.20 every 100 views</p>
          </div>
        </div>
      </section>

      {/* LIVE STATS */}
      <section className="max-w-[1320px] mx-auto px-5 md:px-8">
        <div className="card grid grid-cols-2 md:grid-cols-4 divide-x divide-outline-variant">
          {[
            ["Payouts sent", s ? num(s.payoutsTotal) : "—"],
            ["Paid to clippers", s ? usd(s.paidUsdTotal) : "—"],
            ["Average settle time", s ? `${(s.avgSettleMs / 1000).toFixed(2)}s` : "—"],
            ["Live campaigns", state ? num(state.campaigns.length) : "—"],
          ].map(([k, v]) => (
            <div key={k} className="p-5 md:p-6">
              <p className="label !mb-1">{k}</p>
              <p className="font-display text-2xl md:text-3xl font-bold tabular">{v}</p>
            </div>
          ))}
        </div>
      </section>

      {/* TWO SIDES */}
      <section className="max-w-[1320px] mx-auto px-5 md:px-8 py-16 grid md:grid-cols-2 gap-6">
        <div className="card p-8 flex flex-col gap-5">
          <span className="chip self-start !text-money">For clippers</span>
          <h2 className="font-display text-3xl font-bold">Get paid while the views are still coming in</h2>
          <ul className="flex flex-col gap-3 text-on-surface-variant">
            {[
              "Paid every 100 views, not weeks after the campaign ends",
              "Works in every country: no bank, PayPal or Stripe needed",
              "See every payout land live, with proof of each payment",
              "Budgets are locked up front, so the money is really there",
            ].map((x) => (
              <li key={x} className="flex gap-3">
                <span className="text-money">✓</span>
                {x}
              </li>
            ))}
          </ul>
          <Link href={signedIn ? "/campaigns" : "/signin?next=/campaigns"} className="btn-primary self-start">
            Find a campaign
          </Link>
        </div>
        <div className="card p-8 flex flex-col gap-5">
          <span className="chip self-start !text-on-primary-container">For brands & creators</span>
          <h2 className="font-display text-3xl font-bold">Pay only for views, 100 at a time</h2>
          <ul className="flex flex-col gap-3 text-on-surface-variant">
            {[
              "$1–4 per 1,000 views, vs $10–80 for paid social ads",
              "Budget stays in your wallet until views are paid",
              "Per-clip caps, live spend tracking and one-click pause on suspicious views",
              "5% platform fee — about half the usual marketplace cut",
            ].map((x) => (
              <li key={x} className="flex gap-3">
                <span className="text-primary">✓</span>
                {x}
              </li>
            ))}
          </ul>
          <Link href={signedIn ? "/brand/new" : "/signin?next=/brand/new"} className="btn-secondary self-start">
            Launch a campaign
          </Link>
        </div>
      </section>

      {/* FEATURED CAMPAIGNS */}
      {featured.length > 0 && (
        <section className="max-w-[1320px] mx-auto px-5 md:px-8 pb-16 flex flex-col gap-6">
          <div className="flex items-end justify-between">
            <h2 className="font-display text-3xl font-bold">Campaigns paying now</h2>
            <Link href="/campaigns" className="text-sm font-semibold text-on-primary-container hover:text-on-surface">
              All campaigns →
            </Link>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {featured.map((c) => (
              <CampaignCard key={c.id} c={c} st={state?.campaignStats[c.id]} />
            ))}
          </div>
        </section>
      )}

      {/* COMPARISON */}
      <section className="max-w-[1320px] mx-auto px-5 md:px-8 pb-16 flex flex-col gap-6">
        <h2 className="font-display text-3xl font-bold">Why clippers switch to Tikly</h2>
        <div className="card overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-outline-variant text-left">
                <th className="p-4" />
                <th className="p-4 text-on-surface-variant font-semibold">Typical clipping platforms</th>
                <th className="p-4 font-semibold gradient-text">Tikly</th>
              </tr>
            </thead>
            <tbody>
              {[
                ["When you get paid", "After the campaign ends, or in rounds every ~10 days", "Every 100 views, in seconds"],
                ["Where it works", "Countries supported by Stripe / PayPal", "Anywhere, wallet to wallet"],
                ["Minimum payout", "Often 5,000+ views per post", "100 views"],
                ["Is the budget real?", "You find out when the pool runs dry", "Locked up front, proof on-chain"],
                ["Platform fee", "~10%", "5%"],
              ].map(([k, a, b]) => (
                <tr key={k} className="border-b border-outline-variant last:border-0">
                  <td className="p-4 font-semibold">{k}</td>
                  <td className="p-4 text-on-surface-variant">{a}</td>
                  <td className="p-4 text-money font-semibold">{b}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* LEADERBOARD + HOW */}
      <section className="max-w-[1320px] mx-auto px-5 md:px-8 pb-16 grid lg:grid-cols-2 gap-6">
        <div className="card p-6 flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-2xl font-bold">Top clippers</h2>
            <Link href="/leaderboard" className="text-sm font-semibold text-on-primary-container">
              Leaderboard →
            </Link>
          </div>
          {(state?.leaderboard ?? []).slice(0, 5).map((r, i) => (
            <div key={r.clipper} className="flex items-center gap-3">
              <span className="w-6 text-on-surface-variant font-display font-bold">{i + 1}</span>
              <Avatar name={r.clipper} src={r.avatar} size={36} />
              <div className="flex-1 min-w-0">
                <p className="font-semibold truncate">@{r.clipper}</p>
                <p className="text-xs text-on-surface-variant tabular">
                  {compact(r.views)} views · {num(r.payouts)} payouts
                </p>
              </div>
              <span className="font-display font-bold text-money tabular">{usd(r.earnedUsd)}</span>
            </div>
          ))}
          {state && state.leaderboard.length === 0 && <p className="text-sm text-on-surface-variant">Be the first on the board.</p>}
        </div>
        <div className="card p-6 flex flex-col gap-5">
          <h2 className="font-display text-2xl font-bold">How it works</h2>
          {[
            ["1", "Brand locks a budget", "A funded Fiber payment channel backs every campaign. The funding transaction is public on CKB."],
            ["2", "You post a clip", "Cut the best moments, post on TikTok, YouTube, Instagram or X, and paste the link into Tikly."],
            ["3", "Every 100 views pays out", "Tikly tracks your views. Each 100 new views triggers a Fiber payment from the brand's wallet to yours."],
          ].map(([n, t, d]) => (
            <div key={n} className="flex gap-4">
              <span className="w-9 h-9 shrink-0 rounded-full gradient-bg inline-flex items-center justify-center font-bold">{n}</span>
              <div>
                <p className="font-semibold">{t}</p>
                <p className="text-sm text-on-surface-variant">{d}</p>
              </div>
            </div>
          ))}
          <Link href="/how-it-works" className="text-sm font-semibold text-on-primary-container">
            Read the details →
          </Link>
        </div>
      </section>

      {/* FAQ */}
      <section className="max-w-3xl mx-auto px-5 md:px-8 pb-16 flex flex-col gap-4">
        <h2 className="font-display text-3xl font-bold text-center mb-2">Questions</h2>
        {FAQ.map(([q, a]) => (
          <details key={q} className="card p-5 group">
            <summary className="font-semibold cursor-pointer list-none flex justify-between gap-4">
              {q}
              <span className="text-on-surface-variant group-open:rotate-45 transition-transform">+</span>
            </summary>
            <p className="text-sm text-on-surface-variant mt-3">{a}</p>
          </details>
        ))}
      </section>

      {/* CTA */}
      <section className="max-w-[1320px] mx-auto px-5 md:px-8">
        <div className="rounded-[28px] gradient-bg p-10 md:p-14 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div>
            <h2 className="font-display text-3xl md:text-4xl font-bold text-white">Your next 100 views could pay out in seconds.</h2>
            <p className="text-white/80 mt-2">Free for clippers. Sign in with Google or a CKB wallet.</p>
          </div>
          <Link href={signedIn ? "/campaigns" : "/signin?next=/campaigns"} className="btn-secondary !bg-white !text-[#1a0b2e] !border-white !px-6 !py-3.5">
            Start clipping →
          </Link>
        </div>
      </section>
    </>
  );
}

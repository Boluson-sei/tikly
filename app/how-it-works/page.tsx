import Link from "next/link";

const steps = [
  {
    t: "1. A brand launches a campaign",
    d: "The brand sets a rate per 1,000 views, a total budget and a cap per clip. The budget sits in the brand's Fiber payment channel, funded by a transaction on the CKB blockchain that anyone can check. Unspent budget never leaves the brand's wallet.",
  },
  {
    t: "2. Clippers post and submit",
    d: "Clippers cut short clips from the brand's content, post them on TikTok, YouTube Shorts, Instagram Reels or X, and paste the link into Tikly. The first view reading becomes the baseline: only new views are paid.",
  },
  {
    t: "3. Views are tracked",
    d: "Tikly reads YouTube view counts automatically every few seconds. For TikTok, Instagram and X, the campaign reviewer records the platform's verified view count (official connectors are on the roadmap).",
  },
  {
    t: "4. Every 100 views pays out",
    d: "For each new 100 views, Tikly's payout engine tells the brand's Fiber node to pay the clipper: a single Fiber payment that settles in under a second, for a fee of a fraction of a cent. At $2 per 1,000 views that's $0.20 every 100 views.",
  },
  {
    t: "5. Caps and protection",
    d: "Payouts stop automatically at the clip cap or when the budget runs out. Brands can flag suspicious view spikes and pause a clip with one click.",
  },
];

export default function HowItWorks() {
  return (
    <div className="max-w-3xl mx-auto px-5 md:px-8 py-12 flex flex-col gap-8">
      <div>
        <h1 className="font-display text-[34px] md:text-[44px] font-bold leading-tight">
          How Tikly pays <span className="gradient-text">every 100 views</span>
        </h1>
        <p className="text-on-surface-variant mt-3 text-lg">
          Clipping campaigns usually pay weeks later, in Stripe countries only. Tikly pays in seconds, anywhere, because every payout is a Fiber Network payment.
        </p>
      </div>
      <div className="flex flex-col gap-4">
        {steps.map((s) => (
          <div key={s.t} className="card p-6">
            <h2 className="font-display text-lg font-bold">{s.t}</h2>
            <p className="text-sm text-on-surface-variant mt-2">{s.d}</p>
          </div>
        ))}
      </div>
      <div className="card p-6 flex flex-col gap-3">
        <h2 className="font-display text-xl font-bold">Why Fiber Network?</h2>
        <p className="text-sm text-on-surface-variant">
          A 20-cent payout is impossible on cards (Stripe charges about $0.30 + 2.9% per charge) and too slow and costly as an on-chain transaction every 100 views. Fiber is a
          payment-channel network on CKB: brand and clipper move money off-chain through a funded channel, so each payout settles in about 0.3 seconds for almost nothing.
          The channel's funding transaction on CKB is the public proof that the campaign budget exists.
        </p>
        <div className="grid sm:grid-cols-3 gap-3 mt-2">
          {[
            ["~0.3 s", "average payout settle time"],
            ["≈ $0", "fee per payout on a direct channel"],
            ["Any country", "wallet to wallet, no bank"],
          ].map(([k, v]) => (
            <div key={k} className="rounded-md bg-surface-container-low border border-outline-variant p-4">
              <p className="font-display text-2xl font-bold text-money">{k}</p>
              <p className="text-xs text-on-surface-variant">{v}</p>
            </div>
          ))}
        </div>
      </div>
      <div className="flex gap-3">
        <Link href="/campaigns" className="btn-primary">
          Browse campaigns
        </Link>
        <Link href="/brand/new" className="btn-secondary">
          Launch a campaign
        </Link>
      </div>
    </div>
  );
}

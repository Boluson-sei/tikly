"use client";

import Link from "next/link";
import type { Campaign } from "@/lib/types";
import { PlatformIcon, num, usd } from "./ui";

export function CampaignCard({ c, st }: { c: Campaign; st?: { spentUsd: number; clippers: number; payouts: number } }) {
  const left = Math.max(0, c.budgetUsd - (st?.spentUsd ?? 0));
  const pct = c.budgetUsd ? (left / c.budgetUsd) * 100 : 0;
  return (
    <Link href={`/campaigns/${c.id}`} className="card card-hover overflow-hidden flex flex-col">
      <div className="aspect-video bg-surface-container-low relative">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {c.thumbnail ? <img src={c.thumbnail} alt="" className="w-full h-full object-cover" /> : <div className="w-full h-full gradient-bg opacity-40" />}
        <div className="absolute inset-0 bg-gradient-to-t from-surface/90 via-transparent to-transparent" />
        <span className="absolute top-3 left-3 chip !bg-surface/80">{c.category}</span>
        <span className="absolute top-3 right-3 chip !bg-money-container !text-on-money-container !border-transparent">⚡ every {c.stepViews} views</span>
        <div className="absolute bottom-3 left-3 flex gap-1.5">
          {c.platforms.map((p) => (
            <span key={p} className="w-7 h-7 rounded-full bg-surface/85 inline-flex items-center justify-center">
              <PlatformIcon p={p} size={15} />
            </span>
          ))}
        </div>
      </div>
      <div className="p-4 flex flex-col gap-3 flex-1">
        <div>
          <p className="text-xs text-on-surface-variant">{c.brand}</p>
          <h3 className="font-display font-semibold text-lg leading-snug line-clamp-2">{c.name}</h3>
        </div>
        <div className="flex items-end justify-between mt-auto">
          <div>
            <p className="font-display font-bold text-xl tabular">
              {usd(c.ratePer1kUsd)} <span className="text-sm text-on-surface-variant font-medium">/ 1K views</span>
            </p>
            <p className="text-xs text-money tabular">
              {usd((c.ratePer1kUsd * c.stepViews) / 1000)} paid every {c.stepViews} views
            </p>
          </div>
          <span className="text-xs text-on-surface-variant tabular">{num(st?.clippers ?? 0)} {st?.clippers === 1 ? "clipper" : "clippers"}</span>
        </div>
        <div>
          <div className="flex justify-between text-xs mb-1.5 tabular text-on-surface-variant">
            <span>🔒 {usd(left, 0)} left of {usd(c.budgetUsd, 0)}</span>
            {c.fundingTx && <span className="text-on-money-container">Budget verified</span>}
          </div>
          <div className="h-1.5 bg-surface-container-high rounded-full overflow-hidden">
            <div className="h-full gradient-bg" style={{ width: `${pct}%` }} />
          </div>
        </div>
      </div>
    </Link>
  );
}

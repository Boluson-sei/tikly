"use client";

import Link from "next/link";
import { useState } from "react";
import { useLive } from "@/components/live";
import { PlatformIcon, num, usd } from "@/components/ui";
import type { Platform } from "@/lib/types";
import { platformLabel } from "@/lib/platforms";

const ALL: Platform[] = ["tiktok", "youtube", "instagram", "x"];

export default function Marketplace() {
  const { state } = useLive();
  const [platform, setPlatform] = useState<Platform | "all">("all");
  const [q, setQ] = useState("");
  const list = (state?.campaigns ?? [])
    .filter((c) => platform === "all" || c.platforms.includes(platform))
    .filter((c) => !q || (c.name + c.brand + c.category).toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => b.createdAt - a.createdAt);

  return (
    <div className="max-w-[1360px] mx-auto px-6 py-10 flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-[32px] font-bold">Campaigns</h1>
          <p className="text-on-surface-variant text-sm">Pick a campaign, post a clip, get paid every 100 views.</p>
        </div>
        <input className="field !w-72" placeholder="Search campaigns" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      <div className="flex flex-wrap gap-2">
        {(["all", ...ALL] as const).map((p) => (
          <button
            key={p}
            onClick={() => setPlatform(p)}
            className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full border text-sm font-semibold ${
              platform === p ? "border-primary text-primary bg-primary-container" : "border-outline-variant text-on-surface-variant"
            }`}
          >
            {p !== "all" && <PlatformIcon p={p} size={14} />}
            {p === "all" ? "All platforms" : platformLabel[p]}
          </button>
        ))}
      </div>

      {state && list.length === 0 && (
        <div className="card p-10 text-center text-on-surface-variant">
          No campaigns yet.{" "}
          <Link className="text-secondary underline" href="/brand/new">
            Launch the first one
          </Link>
          .
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {list.map((c) => {
          const st = state!.campaignStats[c.id];
          const left = Math.max(0, c.budgetUsd - (st?.spentUsd ?? 0));
          return (
            <Link key={c.id} href={`/campaigns/${c.id}`} className="card overflow-hidden flex flex-col hover:border-outline transition-colors">
              <div className="aspect-video bg-surface-container-low relative">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {c.thumbnail && <img src={c.thumbnail} alt="" className="w-full h-full object-cover" />}
                <span className="absolute top-3 left-3 text-xs font-semibold bg-surface/90 border border-outline-variant rounded-full px-2.5 py-1">{c.category}</span>
                <span className="absolute top-3 right-3 text-xs font-semibold bg-primary text-on-primary rounded-full px-2.5 py-1">⚡ Paid every {c.stepViews} views</span>
              </div>
              <div className="p-4 flex flex-col gap-3">
                <div>
                  <p className="text-xs text-on-surface-variant">{c.brand}</p>
                  <h3 className="font-display font-semibold text-lg leading-tight">{c.name}</h3>
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-display font-bold text-xl tabular">{usd(c.ratePer1kUsd)} / 1K views</p>
                    <p className="text-xs text-primary tabular">
                      {usd((c.ratePer1kUsd * c.stepViews) / 1000)} every {c.stepViews} views
                    </p>
                  </div>
                  <div className="flex gap-1.5">
                    {c.platforms.map((p) => (
                      <PlatformIcon key={p} p={p} size={18} />
                    ))}
                  </div>
                </div>
                <div>
                  <div className="flex justify-between text-xs mb-1.5 tabular">
                    <span className="text-on-surface-variant">
                      🔒 {usd(left, 0)} of {usd(c.budgetUsd, 0)} locked budget left
                    </span>
                    <span className="text-on-surface-variant">{num(st?.clippers ?? 0)} clippers</span>
                  </div>
                  <div className="h-1.5 bg-surface-container-high rounded-full overflow-hidden">
                    <div className="h-full bg-primary" style={{ width: `${(left / c.budgetUsd) * 100}%` }} />
                  </div>
                  {c.fundingTx && <p className="text-[11px] text-on-success-container mt-1.5">✓ Budget verified on-chain</p>}
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}

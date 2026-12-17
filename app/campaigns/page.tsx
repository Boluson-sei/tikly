"use client";

import { useState } from "react";
import { CampaignCard } from "@/components/CampaignCard";
import { useLive } from "@/components/live";
import { Page, PageTitle, PlatformIcon } from "@/components/ui";
import type { Platform } from "@/lib/types";
import { platformLabel } from "@/lib/platforms";

const ALL: Platform[] = ["tiktok", "youtube", "instagram", "x"];
const SORTS = { new: "Newest", rate: "Highest rate", budget: "Most budget left" } as const;

export default function Marketplace() {
  const { state } = useLive();
  const [platform, setPlatform] = useState<Platform | "all">("all");
  const [cat, setCat] = useState("All");
  const [sort, setSort] = useState<keyof typeof SORTS>("new");
  const [q, setQ] = useState("");
  const cats = ["All", ...Array.from(new Set((state?.campaigns ?? []).map((c) => c.category)))];
  const left = (id: string, budget: number) => budget - (state?.campaignStats[id]?.spentUsd ?? 0);
  const list = (state?.campaigns ?? [])
    .filter((c) => platform === "all" || c.platforms.includes(platform))
    .filter((c) => cat === "All" || c.category === cat)
    .filter((c) => !q || (c.name + c.brand + c.category).toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => (sort === "rate" ? b.ratePer1kUsd - a.ratePer1kUsd : sort === "budget" ? left(b.id, b.budgetUsd) - left(a.id, a.budgetUsd) : b.createdAt - a.createdAt));

  return (
    <Page>
      <PageTitle title="Campaigns" sub="Pick a campaign, post a clip, get paid every 100 views." right={<input className="field !w-72" placeholder="Search campaigns or brands" value={q} onChange={(e) => setQ(e.target.value)} />} />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {(["all", ...ALL] as const).map((p) => (
            <button key={p} onClick={() => setPlatform(p)} className={`chip !py-1.5 !px-3 ${platform === p ? "!border-primary !text-on-surface !bg-primary-container" : ""}`}>
              {p !== "all" && <PlatformIcon p={p} size={14} />}
              {p === "all" ? "All platforms" : platformLabel[p]}
            </button>
          ))}
        </div>
        <div className="flex gap-2">
          <select className="field !w-auto !py-1.5" value={cat} onChange={(e) => setCat(e.target.value)} aria-label="Category">
            {cats.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
          <select className="field !w-auto !py-1.5" value={sort} onChange={(e) => setSort(e.target.value as keyof typeof SORTS)} aria-label="Sort">
            {Object.entries(SORTS).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </div>
      </div>
      {!state && (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {[0, 1, 2].map((i) => (
            <div key={i} className="card h-80 animate-pulse" />
          ))}
        </div>
      )}
      {state && list.length === 0 && <div className="card p-10 text-center text-on-surface-variant">No campaigns match. Try another filter.</div>}
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {list.map((c) => (
          <CampaignCard key={c.id} c={c} st={state!.campaignStats[c.id]} />
        ))}
      </div>
    </Page>
  );
}

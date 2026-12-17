"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { useCampaign } from "@/components/useCampaign";
import { EXPLORER, Page, PayoutFeed, PlatformIcon, StatusChip, num, usd } from "@/components/ui";
import type { Clip } from "@/lib/types";

function SpendChart({ series }: { series: { t: number; v: number }[] }) {
  if (series.length < 2) return <p className="text-sm text-on-surface-variant py-10 text-center">The chart fills in as payouts land.</p>;
  const W = 640,
    H = 180;
  const t0 = series[0].t,
    t1 = series[series.length - 1].t || t0 + 1;
  let cum = 0;
  const pts = series.map((p) => ({ t: p.t, v: (cum += p.v) }));
  const max = cum || 1;
  const d = pts.map((p, i) => `${i ? "L" : "M"}${(((p.t - t0) / (t1 - t0 || 1)) * W).toFixed(1)},${(H - (p.v / max) * (H - 10)).toFixed(1)}`).join(" ");
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-48" preserveAspectRatio="none" role="img" aria-label="Cumulative spend over time">
      <defs>
        <linearGradient id="sg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#D946EF" stopOpacity="0.35" />
          <stop offset="1" stopColor="#8B5CF6" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={`${d} L${W},${H} L0,${H} Z`} fill="url(#sg)" />
      <path d={d} fill="none" stroke="#FF4FD8" strokeWidth="2.5" />
    </svg>
  );
}

function ReviewerViews({ clip, onDone }: { clip: Clip; onDone: () => void }) {
  const [v, setV] = useState("");
  const [err, setErr] = useState<string | null>(null);
  async function save() {
    setErr(null);
    const r = await fetch(`/api/clips/${clip.id}`, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ views: Number(v) }) });
    const j = await r.json();
    if (!r.ok) return setErr(j.error);
    setV("");
    onDone();
  }
  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-center gap-1">
        <input className="field !w-28 !py-1 !text-xs" placeholder={clip.baselineViews === null ? "views now" : "verified views"} value={v} onChange={(e) => setV(e.target.value)} inputMode="numeric" />
        <button className="btn-secondary !py-1 !px-2 !text-xs" onClick={save} disabled={!v}>
          Save
        </button>
      </div>
      {clip.baselineViews === null && <span className="text-[11px] text-on-surface-variant">First reading sets the starting point.</span>}
      {err && <span className="text-xs text-error">{err}</span>}
    </div>
  );
}

export default function BrandDashboard() {
  const { id } = useParams<{ id: string }>();
  const { data, missing, refresh } = useCampaign(id);
  if (missing) return <Page>Campaign not found.</Page>;
  if (!data) return <Page><div className="card h-96 animate-pulse" /></Page>;
  const c = data.campaign;
  const views = data.clips.reduce((a, x) => a + (x.baselineViews === null ? 0 : Math.max(0, x.lastViews - x.baselineViews)), 0);
  const payouts = data.clips.reduce((a, x) => a + x.paidSteps, 0);
  const cpm = views ? (data.spentUsd / views) * 1000 : 0;
  const clippers = new Set(data.clips.map((x) => x.clipper)).size;

  async function setStatus(clipId: string, status: "paused" | "live") {
    await fetch(`/api/clips/${clipId}`, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ status, note: status === "paused" ? "Flagged by brand" : undefined }) });
    refresh();
  }

  const kpis: [string, string, string?][] = [
    ["Paid views", num(views)],
    ["Spent", usd(data.spentUsd)],
    ["Cost per 1K", usd(cpm)],
    ["Payouts sent", num(payouts)],
    ["Clippers", num(clippers)],
    ["Budget left", usd(Math.max(0, c.budgetUsd - data.spentUsd)), "🔒 verified"],
  ];

  return (
    <Page>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Link href="/brand" className="text-sm text-on-surface-variant hover:text-on-surface">
            ← My campaigns
          </Link>
          <h1 className="font-display text-[30px] font-bold leading-tight">{c.name}</h1>
          <p className="text-sm text-on-surface-variant">
            {c.brand} · {usd(c.ratePer1kUsd)} / 1K views · paid every {c.stepViews} views
          </p>
        </div>
        <div className="flex gap-2">
          <Link href={`/campaigns/${c.id}`} className="btn-secondary !text-xs">
            Public page
          </Link>
          {c.fundingTx && (
            <a href={EXPLORER + c.fundingTx} target="_blank" rel="noreferrer" className="btn-secondary !text-xs">
              🔒 Budget proof on CKB ↗
            </a>
          )}
        </div>
      </div>
      {!data.isOwner && <p className="card p-3 text-sm text-on-surface-variant">You&apos;re viewing this campaign&apos;s stats. Only its owner can review clips.</p>}

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        {kpis.map(([k, v, s]) => (
          <div key={k} className="card p-4">
            <span className="label">{k}</span>
            <p className="font-display text-2xl font-bold tabular">{v}</p>
            {s && <p className="text-xs text-on-money-container">{s}</p>}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 flex flex-col gap-6">
          <div className="card p-4">
            <h2 className="font-display font-semibold mb-2">Spend over time</h2>
            <SpendChart series={data.series} />
          </div>
          <div className="card overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-left text-on-surface-variant text-xs">
                <tr className="border-b border-outline-variant">
                  <th className="p-3">Clip</th>
                  <th className="p-3">Views (paid for)</th>
                  <th className="p-3">Paid</th>
                  <th className="p-3">Payouts</th>
                  <th className="p-3">Status</th>
                  {data.isOwner && <th className="p-3">Review</th>}
                </tr>
              </thead>
              <tbody>
                {data.clips.map((x) => (
                  <tr key={x.id} className="border-b border-outline-variant last:border-0 align-middle">
                    <td className="p-3">
                      <a href={x.url} target="_blank" rel="noreferrer" className="flex items-center gap-2 min-w-0 hover:underline">
                        <PlatformIcon p={x.platform} />
                        <span className="truncate max-w-[180px]">@{x.clipper}</span>
                      </a>
                      <span className="text-[11px] text-on-surface-variant">
                        {x.viewSource === "reviewer" ? "Reviewer-verified views" : x.viewSource === "youtube_api" ? "YouTube Data API" : "YouTube public count"}
                      </span>
                    </td>
                    <td className="p-3 tabular">
                      {num(x.lastViews)} <span className="text-on-surface-variant text-xs">(+{num(x.baselineViews === null ? 0 : Math.max(0, x.lastViews - x.baselineViews))})</span>
                    </td>
                    <td className="p-3 tabular text-money font-semibold">{usd(x.earnedUsd)}</td>
                    <td className="p-3 tabular">{num(x.paidSteps)}</td>
                    <td className="p-3">
                      <StatusChip s={x.status} />
                    </td>
                    {data.isOwner && (
                      <td className="p-3">
                        <div className="flex flex-col gap-1.5">
                          {x.viewSource === "reviewer" && !["capped", "budget_out"].includes(x.status) && <ReviewerViews clip={x} onDone={refresh} />}
                          {x.status === "live" && (
                            <button className="text-xs text-error underline text-left" onClick={() => setStatus(x.id, "paused")}>
                              Flag views & pause
                            </button>
                          )}
                          {x.status === "paused" && (
                            <button className="text-xs text-on-primary-container underline text-left" onClick={() => setStatus(x.id, "live")}>
                              Resume payouts
                            </button>
                          )}
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
            {data.clips.length === 0 && <p className="p-8 text-center text-on-surface-variant">No clips yet. Share your campaign page with clippers.</p>}
          </div>
        </div>
        <div className="lg:col-span-4">
          <PayoutFeed payouts={data.payouts} limit={16} />
        </div>
      </div>
    </Page>
  );
}

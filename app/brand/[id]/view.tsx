"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { useLive } from "@/components/live";
import { EXPLORER, PayoutFeed, PlatformIcon, StatusChip, num, usd } from "@/components/ui";
import type { Clip, Payout } from "@/lib/types";

function SpendChart({ payouts }: { payouts: Payout[] }) {
  const ok = payouts.filter((p) => p.status === "Success").sort((a, b) => a.createdAt - b.createdAt);
  if (ok.length < 2) return <p className="text-sm text-on-surface-variant py-10 text-center">The chart fills in as payouts land.</p>;
  const W = 640,
    H = 180;
  const t0 = ok[0].createdAt,
    t1 = ok[ok.length - 1].createdAt || t0 + 1;
  let cum = 0;
  const pts = ok.map((p) => {
    cum += p.amountUsd;
    return { t: p.createdAt, v: cum };
  });
  const max = cum || 1;
  const d = pts.map((p, i) => `${i ? "L" : "M"}${(((p.t - t0) / (t1 - t0 || 1)) * W).toFixed(1)},${(H - (p.v / max) * (H - 10)).toFixed(1)}`).join(" ");
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-48" preserveAspectRatio="none" role="img" aria-label="Cumulative spend over time">
      <path d={`${d} L${W},${H} L0,${H} Z`} fill="#7C5CFF22" />
      <path d={d} fill="none" stroke="#C6FF3D" strokeWidth="2.5" />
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
    <div className="flex items-center gap-1">
      <input className="field !w-28 !py-1 !text-xs" placeholder="verified views" value={v} onChange={(e) => setV(e.target.value)} inputMode="numeric" />
      <button className="btn-secondary !py-1 !px-2 !text-xs" onClick={save} disabled={!v}>
        Save
      </button>
      {err && <span className="text-xs text-error">{err}</span>}
    </div>
  );
}

export default function BrandDashboard() {
  const { id } = useParams<{ id: string }>();
  const { state, refresh } = useLive();
  if (!state) return <div className="max-w-[1360px] mx-auto px-6 py-10 text-on-surface-variant">Loading…</div>;
  const c = state.campaigns.find((x) => x.id === id);
  if (!c) return <div className="max-w-[1360px] mx-auto px-6 py-10">Campaign not found.</div>;
  const st = state.campaignStats[c.id];
  const clips = state.clips.filter((x) => x.campaignId === c.id).sort((a, b) => b.earnedUsd - a.earnedUsd);
  const pays = state.payouts.filter((p) => p.campaignId === c.id);
  const cpm = st.views ? (st.spentUsd / st.views) * 1000 : 0;
  const readOnly = state.mode === "replay";

  async function setStatus(clipId: string, status: "paused" | "live") {
    await fetch(`/api/clips/${clipId}`, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ status, note: status === "paused" ? "Flagged by brand" : undefined }) });
    refresh();
  }

  const kpis: [string, string, string?][] = [
    ["Counted views", num(st.views)],
    ["Spent", usd(st.spentUsd)],
    ["Cost per 1K", usd(cpm)],
    ["Payouts sent", num(st.payouts)],
    ["Active clippers", num(st.clippers)],
    ["Budget left", usd(Math.max(0, c.budgetUsd - st.spentUsd)), "🔒 verified"],
  ];

  return (
    <div className="max-w-[1360px] mx-auto px-6 py-10 flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Link href="/brand" className="text-sm text-on-surface-variant hover:text-on-surface">
            ← Your campaigns
          </Link>
          <h1 className="font-display text-[32px] font-bold leading-tight">{c.name}</h1>
          <p className="text-sm text-on-surface-variant">
            {c.brand} · {usd(c.ratePer1kUsd)} / 1K views · paid every {c.stepViews} views
          </p>
        </div>
        {c.fundingTx && (
          <a href={EXPLORER + c.fundingTx} target="_blank" rel="noreferrer" className="btn-secondary !text-xs">
            🔒 Budget proof on CKB ↗
          </a>
        )}
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        {kpis.map(([k, v, s]) => (
          <div key={k} className="card p-4">
            <span className="label">{k}</span>
            <p className="font-display text-2xl font-bold tabular">{v}</p>
            {s && <p className="text-xs text-on-success-container">{s}</p>}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 flex flex-col gap-6">
          <div className="card p-4">
            <h2 className="font-display font-semibold mb-2">Spend over time</h2>
            <SpendChart payouts={pays} />
          </div>
          <div className="card overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-left text-on-surface-variant text-xs">
                <tr className="border-b border-outline-variant">
                  <th className="p-3">Clip</th>
                  <th className="p-3">Views (counted)</th>
                  <th className="p-3">Paid</th>
                  <th className="p-3">Payouts</th>
                  <th className="p-3">Status</th>
                  <th className="p-3">Review</th>
                </tr>
              </thead>
              <tbody>
                {clips.map((x) => (
                  <tr key={x.id} className="border-b border-outline-variant last:border-0 align-middle">
                    <td className="p-3">
                      <a href={x.url} target="_blank" rel="noreferrer" className="flex items-center gap-2 min-w-0">
                        <PlatformIcon p={x.platform} />
                        <span className="truncate max-w-[180px]">@{x.clipper}</span>
                      </a>
                      <span className="text-[11px] text-on-surface-variant">
                        {x.viewSource === "reviewer" ? "Reviewer-verified views" : x.viewSource === "youtube_api" ? "YouTube Data API" : "YouTube public count"}
                      </span>
                    </td>
                    <td className="p-3 tabular">
                      {num(x.lastViews)} <span className="text-on-surface-variant text-xs">(+{num(Math.max(0, x.lastViews - x.baselineViews))})</span>
                    </td>
                    <td className="p-3 tabular text-primary font-semibold">{usd(x.earnedUsd)}</td>
                    <td className="p-3 tabular">{num(x.paidSteps)}</td>
                    <td className="p-3">
                      <StatusChip s={x.status} />
                    </td>
                    <td className="p-3">
                      {!readOnly && (
                        <div className="flex flex-col gap-1.5">
                          {x.viewSource === "reviewer" && <ReviewerViews clip={x} onDone={refresh} />}
                          {x.status === "live" && (
                            <button className="text-xs text-error underline text-left" onClick={() => setStatus(x.id, "paused")}>
                              Flag views & pause
                            </button>
                          )}
                          {x.status === "paused" && (
                            <button className="text-xs text-secondary underline text-left" onClick={() => setStatus(x.id, "live")}>
                              Resume payouts
                            </button>
                          )}
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {clips.length === 0 && <p className="p-8 text-center text-on-surface-variant">No clips yet. Share the campaign with clippers.</p>}
          </div>
        </div>
        <div className="lg:col-span-4">
          <PayoutFeed payouts={pays} clips={state.clips} limit={16} />
        </div>
      </div>
    </div>
  );
}

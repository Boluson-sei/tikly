"use client";

import { useLive } from "@/components/live";
import { Avatar, Page, PageTitle, compact, num, usd } from "@/components/ui";

export default function Leaderboard() {
  const { state, me } = useLive();
  const rows = state?.leaderboard ?? [];
  const mine = me?.user?.handle?.toLowerCase();
  return (
    <Page narrow>
      <PageTitle title="Leaderboard" sub="Top clippers by earnings. Every dollar here was paid out over Fiber, 100 views at a time." />
      <div className="grid grid-cols-3 gap-4">
        {rows.slice(0, 3).map((r, i) => (
          <div key={r.clipper} className={`card p-5 flex flex-col items-center gap-2 text-center ${i === 0 ? "!border-primary" : ""}`}>
            <span className="text-2xl">{["🥇", "🥈", "🥉"][i]}</span>
            <Avatar name={r.clipper} src={r.avatar} size={52} />
            <p className="font-semibold truncate max-w-full">@{r.clipper}</p>
            <p className="font-display text-xl font-bold text-money tabular">{usd(r.earnedUsd)}</p>
            <p className="text-xs text-on-surface-variant tabular">{compact(r.views)} views</p>
          </div>
        ))}
      </div>
      <div className="card overflow-hidden">
        <table className="w-full text-sm">
          <thead className="text-left text-xs text-on-surface-variant">
            <tr className="border-b border-outline-variant">
              <th className="p-3 w-12">#</th>
              <th className="p-3">Clipper</th>
              <th className="p-3 text-right">Paid views</th>
              <th className="p-3 text-right hidden sm:table-cell">Payouts</th>
              <th className="p-3 text-right">Earned</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={r.clipper} className={`border-b border-outline-variant last:border-0 ${r.clipper.toLowerCase() === mine ? "bg-primary-container/40" : ""}`}>
                <td className="p-3 font-display font-bold text-on-surface-variant">{i + 1}</td>
                <td className="p-3">
                  <span className="flex items-center gap-2">
                    <Avatar name={r.clipper} src={r.avatar} size={28} />@{r.clipper}
                  </span>
                </td>
                <td className="p-3 text-right tabular">{num(r.views)}</td>
                <td className="p-3 text-right tabular hidden sm:table-cell">{num(r.payouts)}</td>
                <td className="p-3 text-right tabular text-money font-semibold">{usd(r.earnedUsd)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {state && rows.length === 0 && <p className="p-8 text-center text-on-surface-variant">No clippers yet.</p>}
      </div>
    </Page>
  );
}

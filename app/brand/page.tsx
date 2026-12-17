"use client";

import Link from "next/link";
import { useLive } from "@/components/live";
import { PlatformIcon, num, usd } from "@/components/ui";

export default function BrandHome() {
  const { state } = useLive();
  const brand = state?.nodes?.brand?.online ? state.nodes.brand : null;
  return (
    <div className="max-w-[1360px] mx-auto px-6 py-10 flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-[32px] font-bold">Your campaigns</h1>
          <p className="text-sm text-on-surface-variant">Pay only for verified views, in 100-view steps. Unspent budget never leaves your wallet.</p>
        </div>
        <Link href="/brand/new" className="btn-primary">
          + Launch a campaign
        </Link>
      </div>
      {brand && (
        <div className="card p-4 flex flex-wrap gap-8 text-sm">
          <div>
            <span className="label">Brand wallet (Fiber) available to pay out</span>
            <p className="font-display text-2xl font-bold tabular">{usd(brand.localCkb * (state!.ckbUsd || 0.0013))}</p>
            <p className="text-xs text-on-surface-variant tabular">≈ {num(Math.round(brand.localCkb))} CKB in {brand.channels} channel(s)</p>
          </div>
          <div className="min-w-0">
            <span className="label">Funding on CKB</span>
            {brand.fundingTxs.map((t) => (
              <a key={t} href={`https://pudge.explorer.nervos.org/transaction/${t}`} target="_blank" rel="noreferrer" className="block font-mono text-xs text-secondary underline truncate">
                {t}
              </a>
            ))}
          </div>
        </div>
      )}
      <div className="card overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="text-left text-on-surface-variant text-xs">
            <tr className="border-b border-outline-variant">
              <th className="p-3">Campaign</th>
              <th className="p-3">Platforms</th>
              <th className="p-3">Rate</th>
              <th className="p-3">Views</th>
              <th className="p-3">Spent / budget</th>
              <th className="p-3">Payouts</th>
              <th className="p-3" />
            </tr>
          </thead>
          <tbody>
            {(state?.campaigns ?? []).map((c) => {
              const st = state!.campaignStats[c.id];
              return (
                <tr key={c.id} className="border-b border-outline-variant last:border-0">
                  <td className="p-3">
                    <p className="font-semibold">{c.name}</p>
                    <p className="text-xs text-on-surface-variant">{c.brand}</p>
                  </td>
                  <td className="p-3">
                    <span className="flex gap-1">
                      {c.platforms.map((p) => (
                        <PlatformIcon key={p} p={p} />
                      ))}
                    </span>
                  </td>
                  <td className="p-3 tabular">{usd(c.ratePer1kUsd)} / 1K</td>
                  <td className="p-3 tabular">{num(st?.views ?? 0)}</td>
                  <td className="p-3 tabular">
                    {usd(st?.spentUsd ?? 0)} / {usd(c.budgetUsd, 0)}
                  </td>
                  <td className="p-3 tabular">{num(st?.payouts ?? 0)}</td>
                  <td className="p-3 text-right">
                    <Link href={`/brand/${c.id}`} className="btn-secondary !py-1.5 !text-xs">
                      Open dashboard
                    </Link>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {state && state.campaigns.length === 0 && <p className="p-8 text-center text-on-surface-variant">No campaigns yet.</p>}
      </div>
    </div>
  );
}

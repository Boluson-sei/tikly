"use client";

import Link from "next/link";
import { useLive } from "@/components/live";
import { Page, PageTitle, PlatformIcon, SignInGate, compact, num, usd } from "@/components/ui";

export default function BrandHome() {
  const { state, me } = useLive();
  const mine = (state?.campaigns ?? []).filter((c) => me?.user && c.ownerId === me.user.id);
  const totals = mine.reduce(
    (a, c) => {
      const s = state!.campaignStats[c.id];
      return { spent: a.spent + (s?.spentUsd ?? 0), views: a.views + (s?.views ?? 0), payouts: a.payouts + (s?.payouts ?? 0), budget: a.budget + c.budgetUsd };
    },
    { spent: 0, views: 0, payouts: 0, budget: 0 },
  );
  return (
    <Page>
      <PageTitle
        title="My campaigns"
        sub="Pay only for verified views, 100 at a time. Unspent budget never leaves your wallet."
        right={
          <Link href="/brand/new" className="btn-primary">
            + Launch a campaign
          </Link>
        }
      />
      <SignInGate what="run campaigns">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            ["Paid views", compact(totals.views)],
            ["Spent", usd(totals.spent)],
            ["Payouts sent", num(totals.payouts)],
            ["Budget left", usd(Math.max(0, totals.budget - totals.spent))],
          ].map(([k, v]) => (
            <div key={k} className="card p-4">
              <span className="label">{k}</span>
              <p className="font-display text-2xl font-bold tabular">{v}</p>
            </div>
          ))}
        </div>
        {mine.length === 0 ? (
          <div className="card p-10 text-center flex flex-col items-center gap-3">
            <p className="font-display text-xl font-bold">Launch your first campaign</p>
            <p className="text-sm text-on-surface-variant max-w-md">Set a rate per 1,000 views and a budget. Clippers start posting, and each 100 views is paid automatically over Fiber.</p>
            <Link href="/brand/new" className="btn-primary">
              Launch a campaign
            </Link>
          </div>
        ) : (
          <div className="card overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-left text-on-surface-variant text-xs">
                <tr className="border-b border-outline-variant">
                  <th className="p-3">Campaign</th>
                  <th className="p-3">Platforms</th>
                  <th className="p-3">Rate</th>
                  <th className="p-3">Paid views</th>
                  <th className="p-3">Spent / budget</th>
                  <th className="p-3">Clips</th>
                  <th className="p-3" />
                </tr>
              </thead>
              <tbody>
                {mine.map((c) => {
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
                      <td className="p-3 tabular">{num(st?.clips ?? 0)}</td>
                      <td className="p-3 text-right">
                        <Link href={`/brand/${c.id}`} className="btn-secondary !py-1.5 !text-xs">
                          Manage
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </SignInGate>
    </Page>
  );
}

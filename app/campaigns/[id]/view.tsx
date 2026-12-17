"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { useLive } from "@/components/live";
import { useCampaign } from "@/components/useCampaign";
import { Avatar, EXPLORER, Page, PayoutFeed, PlatformIcon, StatusChip, compact, num, usd } from "@/components/ui";
import { detectPlatform, platformLabel } from "@/lib/platforms";

export default function CampaignDetail() {
  const { id } = useParams<{ id: string }>();
  const { me, refresh: refreshMe } = useLive();
  const { data, missing, refresh } = useCampaign(id);
  const router = useRouter();
  const [url, setUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  if (missing) return <Page>Campaign not found.</Page>;
  if (!data) return <Page><div className="card h-96 animate-pulse" /></Page>;
  const c = data.campaign;
  const left = Math.max(0, c.budgetUsd - data.spentUsd);
  const perStep = (c.ratePer1kUsd * c.stepViews) / 1000;
  const det = url ? detectPlatform(url) : null;
  const user = me?.user;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    const r = await fetch("/api/clips", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ campaignId: c.id, url }) });
    const j = await r.json();
    setBusy(false);
    if (!r.ok) return setErr(j.error || "Something went wrong");
    refresh();
    refreshMe();
    router.push("/dashboard");
  }

  return (
    <Page>
      <Link href="/campaigns" className="text-sm text-on-surface-variant hover:text-on-surface">
        ← All campaigns
      </Link>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-7 flex flex-col gap-6">
          <div className="card overflow-hidden">
            <div className="aspect-video bg-surface-container-low relative">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {c.thumbnail ? <img src={c.thumbnail} alt="" className="w-full h-full object-cover" /> : <div className="w-full h-full gradient-bg opacity-40" />}
              <div className="absolute inset-0 bg-gradient-to-t from-surface via-surface/20 to-transparent" />
              <div className="absolute bottom-0 p-6">
                <p className="text-sm text-on-surface-variant">
                  {c.brand} · {c.category}
                </p>
                <h1 className="font-display text-[28px] md:text-[34px] font-bold leading-tight">{c.name}</h1>
              </div>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 divide-x divide-outline-variant border-t border-outline-variant">
              {[
                ["Rate", `${usd(c.ratePer1kUsd)} / 1K`, `${usd(perStep)} every ${c.stepViews} views`],
                ["Budget left", usd(left, 0), `of ${usd(c.budgetUsd, 0)}`],
                ["Max per clip", usd(c.perClipCapUsd, 0), `≈ ${compact((c.perClipCapUsd / c.ratePer1kUsd) * 1000)} views`],
                ["Clips", num(data.clips.length), `${num(data.payouts.length ? data.clips.reduce((a, k) => a + k.paidSteps, 0) : 0)} payouts`],
              ].map(([k, v, s]) => (
                <div key={k} className="p-4">
                  <p className="label !mb-1">{k}</p>
                  <p className="font-display text-xl font-bold tabular">{v}</p>
                  <p className="text-xs text-on-surface-variant tabular">{s}</p>
                </div>
              ))}
            </div>
          </div>

          {c.description && (
            <div className="card p-6">
              <h2 className="font-display font-semibold mb-2">About this campaign</h2>
              <p className="text-sm text-on-surface-variant whitespace-pre-line">{c.description}</p>
            </div>
          )}

          <div className="card p-6 flex flex-col gap-3 text-sm">
            <h2 className="font-display font-semibold">Rules</h2>
            <ul className="flex flex-col gap-2 text-on-surface-variant">
              <li className="flex gap-2">
                <span className="text-primary">•</span> Platforms: {c.platforms.map((p) => platformLabel[p]).join(", ")}
              </li>
              {c.minSeconds > 0 && (
                <li className="flex gap-2">
                  <span className="text-primary">•</span> Clip at least {c.minSeconds} seconds long
                </li>
              )}
              {c.hashtag && (
                <li className="flex gap-2">
                  <span className="text-primary">•</span> Include {c.hashtag} in your caption
                </li>
              )}
              <li className="flex gap-2">
                <span className="text-primary">•</span> Only views after you submit are paid. Suspicious spikes are paused for review.
              </li>
            </ul>
            {c.sourceUrl && (
              <a href={c.sourceUrl} target="_blank" rel="noreferrer" className="btn-secondary self-start !py-2 mt-1">
                Open source content to clip ↗
              </a>
            )}
            {c.fundingTx && (
              <p className="text-xs text-on-money-container mt-2">
                🔒 Budget verified: backed by a funded Fiber channel. Funding transaction on CKB:{" "}
                <a className="underline font-mono" href={EXPLORER + c.fundingTx} target="_blank" rel="noreferrer">
                  {c.fundingTx.slice(0, 10)}…{c.fundingTx.slice(-6)}
                </a>
              </p>
            )}
          </div>

          <div className="card p-6 flex flex-col gap-3">
            <h2 className="font-display font-semibold">Top clips ({data.clips.length})</h2>
            {data.clips.length === 0 && <p className="text-sm text-on-surface-variant">No clips yet. Be the first clipper.</p>}
            {data.clips.slice(0, 10).map((x) => (
              <div key={x.id} className="flex items-center gap-3 text-sm">
                <Avatar name={x.clipper} size={30} />
                <span className="flex items-center gap-2 min-w-0 flex-1">
                  <PlatformIcon p={x.platform} />
                  <a href={x.url} target="_blank" rel="noreferrer" className="truncate hover:underline">
                    @{x.clipper}
                  </a>
                </span>
                <span className="tabular text-on-surface-variant hidden sm:inline">{compact(x.baselineViews === null ? 0 : Math.max(0, x.lastViews - x.baselineViews))} views</span>
                <span className="tabular text-money font-semibold w-20 text-right">{usd(x.earnedUsd)}</span>
                <StatusChip s={x.status} />
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 flex flex-col gap-6">
          <div className="card p-6 flex flex-col gap-4 lg:sticky lg:top-24">
            <div>
              <h2 className="font-display text-xl font-bold">Submit your clip</h2>
              <p className="text-sm text-on-surface-variant">
                Earn <span className="text-money font-semibold">{usd(perStep)}</span> for every {c.stepViews} new views, paid in seconds.
              </p>
            </div>
            {!me ? (
              <div className="h-24 animate-pulse rounded-md bg-surface-container-high" />
            ) : !user ? (
              <Link href={`/signin?next=/campaigns/${c.id}`} className="btn-primary !py-3">
                Sign in to submit a clip
              </Link>
            ) : !user.handle ? (
              <Link href="/settings?welcome=1" className="btn-primary !py-3">
                Set your clipper handle first
              </Link>
            ) : (
              <form onSubmit={submit} className="flex flex-col gap-3">
                <div>
                  <label className="label" htmlFor="url">
                    Clip link
                  </label>
                  <div className="relative">
                    <input id="url" className="field !pr-10" placeholder="https://www.tiktok.com/@you/video/…" value={url} onChange={(e) => setUrl(e.target.value)} required />
                    {det && (
                      <span className="absolute right-3 top-1/2 -translate-y-1/2">
                        <PlatformIcon p={det.platform} size={18} />
                      </span>
                    )}
                  </div>
                  {det && <p className="text-xs text-on-surface-variant mt-1">Detected: {platformLabel[det.platform]}</p>}
                </div>
                <div className="text-xs text-on-surface-variant bg-surface-container-low border border-outline-variant rounded-md p-3 flex flex-col gap-1">
                  <span>
                    Posting as <span className="text-on-surface font-semibold">@{user.handle}</span>
                  </span>
                  <span>
                    Payouts to: <span className="text-on-surface font-semibold">{user.payoutMode === "own" ? "your own Fiber node" : "your Tikly Wallet"}</span> ·{" "}
                    <Link href="/settings" className="underline">
                      change
                    </Link>
                  </span>
                  <span>YouTube views are read automatically; TikTok, Instagram and X views are verified by the campaign reviewer.</span>
                </div>
                {err && <p className="text-sm text-error">{err}</p>}
                <button className="btn-primary !py-3" disabled={busy}>
                  {busy ? "Checking clip…" : "Submit clip"}
                </button>
              </form>
            )}
          </div>
          <PayoutFeed payouts={data.payouts} title="Payouts in this campaign" limit={8} />
        </div>
      </div>
    </Page>
  );
}

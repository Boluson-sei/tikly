"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { useLive } from "@/components/live";
import { useClipperId } from "@/components/clipper-id";
import { EXPLORER, PlatformIcon, StatusChip, num, usd } from "@/components/ui";
import { detectPlatform, platformLabel } from "@/lib/platforms";

export default function CampaignDetail() {
  const { id } = useParams<{ id: string }>();
  const { state, refresh } = useLive();
  const router = useRouter();
  const demoPubkey = state?.nodes?.clipper?.online ? state.nodes.clipper.pubkey : undefined;
  const [me, saveMe] = useClipperId(demoPubkey);
  const [url, setUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const c = state?.campaigns.find((x) => x.id === id);
  if (!state) return <div className="max-w-[1360px] mx-auto px-6 py-10 text-on-surface-variant">Loading…</div>;
  if (!c) return <div className="max-w-[1360px] mx-auto px-6 py-10">Campaign not found.</div>;
  const st = state.campaignStats[c.id];
  const left = Math.max(0, c.budgetUsd - (st?.spentUsd ?? 0));
  const det = url ? detectPlatform(url) : null;
  const clips = state.clips.filter((x) => x.campaignId === c.id);
  const perStep = (c.ratePer1kUsd * c.stepViews) / 1000;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    saveMe(me);
    const r = await fetch("/api/clips", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ campaignId: c!.id, url, clipper: me.handle, payoutPubkey: me.pubkey }),
    });
    const j = await r.json();
    setBusy(false);
    if (!r.ok) return setErr(j.error || "Something went wrong");
    refresh();
    router.push("/clipper");
  }

  return (
    <div className="max-w-[1360px] mx-auto px-6 py-10 grid grid-cols-1 lg:grid-cols-12 gap-8">
      <div className="lg:col-span-7 flex flex-col gap-6">
        <Link href="/campaigns" className="text-sm text-on-surface-variant hover:text-on-surface">
          ← All campaigns
        </Link>
        <div>
          <p className="text-sm text-on-surface-variant">
            {c.brand} · {c.category}
          </p>
          <h1 className="font-display text-[32px] font-bold leading-tight">{c.name}</h1>
        </div>
        <div className="card overflow-hidden aspect-video bg-surface-container-low">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {c.thumbnail && <img src={c.thumbnail} alt="" className="w-full h-full object-cover" />}
        </div>
        {c.sourceUrl && (
          <a href={c.sourceUrl} target="_blank" rel="noreferrer" className="text-sm text-secondary underline">
            Source content to clip ↗
          </a>
        )}
        <div className="card p-5 grid sm:grid-cols-3 gap-4">
          <div>
            <span className="label">Rate</span>
            <p className="font-display font-bold text-xl tabular">{usd(c.ratePer1kUsd)} / 1K</p>
            <p className="text-xs text-primary tabular">
              {usd(perStep)} every {c.stepViews} views
            </p>
          </div>
          <div>
            <span className="label">Locked budget left</span>
            <p className="font-display font-bold text-xl tabular">{usd(left, 0)}</p>
            <p className="text-xs text-on-surface-variant tabular">of {usd(c.budgetUsd, 0)}</p>
          </div>
          <div>
            <span className="label">Max per clip</span>
            <p className="font-display font-bold text-xl tabular">{usd(c.perClipCapUsd, 0)}</p>
            <p className="text-xs text-on-surface-variant tabular">≈ {num(Math.round((c.perClipCapUsd / c.ratePer1kUsd) * 1000))} views</p>
          </div>
        </div>
        <div className="card p-5 flex flex-col gap-2 text-sm">
          <h2 className="font-display font-semibold">Rules</h2>
          <ul className="list-disc pl-5 text-on-surface-variant space-y-1">
            <li>
              Platforms: {c.platforms.map((p) => platformLabel[p]).join(", ")}
            </li>
            {c.minSeconds > 0 && <li>Clip at least {c.minSeconds} seconds long</li>}
            {c.hashtag && <li>Include {c.hashtag} in the caption</li>}
            <li>Only views after you submit are paid. Suspicious view spikes are paused for review.</li>
          </ul>
          {c.fundingTx && (
            <p className="text-xs text-on-success-container mt-2">
              ✓ Budget verified: the brand&apos;s Fiber channel was funded on CKB in{" "}
              <a className="underline font-mono" href={EXPLORER + c.fundingTx} target="_blank" rel="noreferrer">
                {c.fundingTx.slice(0, 10)}…{c.fundingTx.slice(-6)}
              </a>
            </p>
          )}
        </div>
      </div>

      <div className="lg:col-span-5 flex flex-col gap-6">
        <form onSubmit={submit} className="card p-5 flex flex-col gap-4 lg:sticky lg:top-24">
          <h2 className="font-display text-xl font-bold">Submit your clip</h2>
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
          <div>
            <label className="label" htmlFor="handle">
              Your handle
            </label>
            <input id="handle" className="field" placeholder="@yourname" value={me.handle} onChange={(e) => saveMe({ ...me, handle: e.target.value })} required />
          </div>
          <div>
            <label className="label" htmlFor="pk">
              Payout wallet (Fiber node ID)
            </label>
            <input id="pk" className="field font-mono !text-xs" value={me.pubkey} onChange={(e) => saveMe({ ...me, pubkey: e.target.value.trim() })} required />
            {me.pubkey === demoPubkey && <p className="text-xs text-on-surface-variant mt-1">Using the Tikly demo wallet (a real Fiber node on testnet).</p>}
          </div>
          <p className="text-xs text-on-surface-variant">
            Views are checked automatically for YouTube. TikTok, Instagram and X views are verified by the campaign reviewer. You&apos;re paid {usd(perStep)} for every{" "}
            {c.stepViews} new views.
          </p>
          {err && <p className="text-sm text-error">{err}</p>}
          <button className="btn-primary" disabled={busy || state.mode === "replay"}>
            {busy ? "Checking clip…" : "Submit clip"}
          </button>
          {state.mode === "replay" && <p className="text-xs text-on-surface-variant">Submitting is disabled in the hosted recording.</p>}
        </form>

        <div className="card p-5 flex flex-col gap-3">
          <h2 className="font-display font-semibold">Clips in this campaign ({clips.length})</h2>
          {clips.map((x) => (
            <div key={x.id} className="flex items-center justify-between gap-3 text-sm">
              <span className="flex items-center gap-2 min-w-0">
                <PlatformIcon p={x.platform} />
                <span className="truncate">@{x.clipper}</span>
              </span>
              <span className="tabular text-on-surface-variant">{num(Math.max(0, x.lastViews - x.baselineViews))} views</span>
              <span className="tabular text-primary font-semibold">{usd(x.earnedUsd)}</span>
              <StatusChip s={x.status} />
            </div>
          ))}
          {clips.length === 0 && <p className="text-sm text-on-surface-variant">Be the first clipper.</p>}
        </div>
      </div>
    </div>
  );
}

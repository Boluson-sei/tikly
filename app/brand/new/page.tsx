"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useLive } from "@/components/live";
import { EXPLORER, Page, PageTitle, PlatformIcon, SignInGate, compact, num, usd } from "@/components/ui";
import type { Campaign, Platform } from "@/lib/types";
import { platformLabel } from "@/lib/platforms";

const STEPS = ["Content", "Rules", "Pricing", "Fund"];
const ALL: Platform[] = ["tiktok", "youtube", "instagram", "x"];

export default function NewCampaign() {
  const { state, refresh } = useLive();
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [f, setF] = useState({
    name: "",
    brand: "",
    category: "Podcast",
    description: "",
    sourceUrl: "",
    platforms: [...ALL] as Platform[],
    minSeconds: 15,
    hashtag: "",
    perClipCapUsd: 25,
    ratePer1kUsd: 2,
    budgetUsd: 100,
  });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [done, setDone] = useState<Campaign | null>(null);
  const set = (k: keyof typeof f, v: unknown) => setF((x) => ({ ...x, [k]: v }));
  const brand = state?.nodes?.brand?.online ? state.nodes.brand : null;
  const ckbUsd = state?.ckbUsd || 0.0013;

  async function launch() {
    setBusy(true);
    setErr(null);
    const r = await fetch("/api/campaigns", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(f) });
    const j = await r.json();
    setBusy(false);
    if (!r.ok) return setErr(j.error);
    setDone(j);
    refresh();
  }

  const canNext = [f.name.trim() && f.brand.trim(), f.platforms.length > 0, f.ratePer1kUsd > 0 && f.budgetUsd > 0, true][step];

  return (
    <Page narrow>
      <PageTitle title="Launch a campaign" sub="Clippers post your content; you pay every 100 verified views." />
      <SignInGate what="launch a campaign">
        <ol className="grid grid-cols-4 gap-2">
          {STEPS.map((s, i) => (
            <li key={s} className={`flex flex-col gap-2 text-sm font-semibold ${i <= step ? "text-on-surface" : "text-on-surface-variant"}`}>
              <span className={`h-1.5 rounded-full ${i <= step ? "gradient-bg" : "bg-surface-container-high"}`} />
              {i + 1}. {s}
            </li>
          ))}
        </ol>

        <div className="card p-6 flex flex-col gap-5">
          {step === 0 && (
            <>
              <div>
                <label className="label" htmlFor="n">Campaign name</label>
                <input id="n" className="field" value={f.name} onChange={(e) => set("name", e.target.value)} placeholder="Best moments from Episode 112" />
              </div>
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="label" htmlFor="b">Brand or creator</label>
                  <input id="b" className="field" value={f.brand} onChange={(e) => set("brand", e.target.value)} placeholder="The Late Night Pod" />
                </div>
                <div>
                  <label className="label" htmlFor="c">Category</label>
                  <select id="c" className="field" value={f.category} onChange={(e) => set("category", e.target.value)}>
                    {["Podcast", "Gaming", "Music", "Brand", "Sports", "Education", "Tech", "Entertainment"].map((c) => (
                      <option key={c}>{c}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="label" htmlFor="s">Source content link (what clippers cut from)</label>
                <input id="s" className="field" value={f.sourceUrl} onChange={(e) => set("sourceUrl", e.target.value)} placeholder="https://www.youtube.com/watch?v=…" />
              </div>
              <div>
                <label className="label" htmlFor="d">Brief for clippers</label>
                <textarea id="d" className="field min-h-24" value={f.description} onChange={(e) => set("description", e.target.value)} placeholder="Which moments to clip, tone, what to avoid…" />
              </div>
            </>
          )}
          {step === 1 && (
            <>
              <div>
                <span className="label">Platforms</span>
                <div className="flex flex-wrap gap-2">
                  {ALL.map((p) => {
                    const on = f.platforms.includes(p);
                    return (
                      <button
                        type="button"
                        key={p}
                        onClick={() => set("platforms", on ? f.platforms.filter((x) => x !== p) : [...f.platforms, p])}
                        className={`inline-flex items-center gap-2 px-3 py-2 rounded-md border text-sm font-semibold ${on ? "border-primary bg-primary-container" : "border-outline-variant text-on-surface-variant"}`}
                      >
                        <PlatformIcon p={p} /> {platformLabel[p]}
                      </button>
                    );
                  })}
                </div>
              </div>
              <div className="grid sm:grid-cols-3 gap-4">
                <div>
                  <label className="label" htmlFor="m">Min clip length (s)</label>
                  <input id="m" type="number" className="field" value={f.minSeconds} onChange={(e) => set("minSeconds", Number(e.target.value))} />
                </div>
                <div>
                  <label className="label" htmlFor="h">Required hashtag</label>
                  <input id="h" className="field" value={f.hashtag} onChange={(e) => set("hashtag", e.target.value)} placeholder="#latenightpod" />
                </div>
                <div>
                  <label className="label" htmlFor="cap">Max per clip ($)</label>
                  <input id="cap" type="number" className="field" value={f.perClipCapUsd} onChange={(e) => set("perClipCapUsd", Number(e.target.value))} />
                </div>
              </div>
            </>
          )}
          {step === 2 && (
            <>
              <div>
                <div className="flex justify-between">
                  <label className="label" htmlFor="r">Rate per 1,000 views</label>
                  <span className="font-display font-bold tabular">{usd(f.ratePer1kUsd)}</span>
                </div>
                <input id="r" type="range" min={0.5} max={10} step={0.25} value={f.ratePer1kUsd} onChange={(e) => set("ratePer1kUsd", Number(e.target.value))} className="w-full accent-[#D946EF]" />
                <p className="text-sm text-money font-semibold tabular mt-1">= {usd(f.ratePer1kUsd / 10)} paid every 100 views</p>
              </div>
              <div>
                <label className="label" htmlFor="bud">Total budget ($, max $200 on testnet)</label>
                <input id="bud" type="number" className="field" value={f.budgetUsd} onChange={(e) => set("budgetUsd", Number(e.target.value))} />
                <p className="text-sm text-on-surface-variant mt-2 tabular">
                  ≈ {compact((f.budgetUsd / f.ratePer1kUsd) * 1000)} views for {usd(f.budgetUsd, 0)} · ≈ {num(f.budgetUsd / (f.ratePer1kUsd / 10))} payouts · 5% Tikly fee
                </p>
              </div>
            </>
          )}
          {step === 3 && !done && (
            <>
              <div className="grid sm:grid-cols-2 gap-4">
                <div className="rounded-md bg-surface-container-low border border-outline-variant p-4">
                  <span className="label">Budget to lock</span>
                  <p className="font-display text-3xl font-bold tabular">{usd(f.budgetUsd)}</p>
                  <p className="text-xs text-on-surface-variant tabular">≈ {num(f.budgetUsd / ckbUsd)} CKB</p>
                </div>
                <div className="rounded-md bg-surface-container-low border border-outline-variant p-4">
                  <span className="label">Funding wallet (Fiber)</span>
                  <p className="font-display text-3xl font-bold tabular">{brand ? usd(brand.localCkb * ckbUsd) : "offline"}</p>
                  <p className="text-xs text-on-surface-variant tabular">≈ {num(brand?.localCkb ?? 0)} CKB available in payment channels</p>
                </div>
              </div>
              <p className="text-sm text-on-surface-variant">
                Each payout goes straight from the funding wallet&apos;s Fiber channel to the clipper, so unspent budget never leaves it. On testnet, campaigns are funded by Tikly&apos;s
                brand wallet; on mainnet you connect your own.
              </p>
              {err && <p className="text-sm text-error">{err}</p>}
            </>
          )}
          {done && (
            <div className="flex flex-col gap-3 items-start">
              <p className="font-display text-2xl font-bold text-money">Budget locked ✓ — proof on-chain</p>
              <p className="text-sm text-on-surface-variant">
                Your campaign is live for clippers. Funding transaction on CKB:{" "}
                <a className="text-on-primary-container underline font-mono break-all" href={EXPLORER + done.fundingTx} target="_blank" rel="noreferrer">
                  {done.fundingTx}
                </a>
              </p>
              <button className="btn-primary" onClick={() => router.push(`/brand/${done.id}`)}>
                Open campaign dashboard →
              </button>
            </div>
          )}
        </div>

        {!done && (
          <div className="flex justify-between">
            <button className="btn-secondary" disabled={step === 0} onClick={() => setStep(step - 1)}>
              Back
            </button>
            {step < 3 ? (
              <button className="btn-primary" disabled={!canNext} onClick={() => setStep(step + 1)}>
                Continue
              </button>
            ) : (
              <button className="btn-primary" disabled={busy || !brand} onClick={launch}>
                {busy ? "Locking…" : "Lock budget & launch"}
              </button>
            )}
          </div>
        )}
      </SignInGate>
    </Page>
  );
}

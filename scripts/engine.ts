/*
 * Tikly payout engine. Runs next to the Fiber nodes and shares the Postgres database with the web app.
 * Every POLL_MS it:
 *   1. publishes the Fiber node balances / channel funding txs (the web app can't reach the nodes),
 *   2. reads each YouTube clip's view count (first reading = baseline: only later views are paid),
 *   3. pays every new 100-view step from the brand node to the clip's payout node with a Fiber keysend.
 * Tikly never receives the brand's money: the brand node pays the clipper's node directly.
 *
 *   npm run engine
 */
import { campaignSpent, getCampaign, getClip, kvGet, kvSet, listClips, newId, recordPayout, setClipStatus, setClipViews } from "../lib/db";
import { readViews } from "../lib/views";
import { fetchCkbUsd, usdToShannons, FALLBACK_CKB_USD } from "../lib/price";
import { BRAND_RPC, CLIPPER_RPC, keysend, nodeSummary, waitForPayment, fromHex, shannonsToCkb } from "../lib/fiber";
import type { Campaign, Clip, Payout } from "../lib/types";

const POLL_MS = Number(process.env.POLL_MS || 20000);
const MAX_STEPS_PER_TICK = Number(process.env.MAX_STEPS_PER_TICK || 20);

const log = (...a: unknown[]) => console.log(new Date().toISOString().slice(11, 19), ...a);

async function price() {
  const cur = await kvGet<{ usd: number; at: number }>("ckb_usd");
  if (cur && Date.now() - cur.at < 10 * 60_000) return cur.usd;
  const usd = (await fetchCkbUsd()) ?? cur?.usd ?? FALLBACK_CKB_USD;
  await kvSet("ckb_usd", { usd, at: Date.now() });
  log("CKB/USD", usd);
  return usd;
}

async function publishNodes() {
  const [brand, clipper] = await Promise.all([nodeSummary(BRAND_RPC), nodeSummary(CLIPPER_RPC)]);
  await kvSet("nodes", { brand, clipper, at: Date.now() });
  return { brand, clipper };
}

async function payStep(clip: Clip, campaign: Campaign, ckbUsd: number, stepIndex: number): Promise<Payout> {
  const amountUsd = (campaign.ratePer1kUsd * campaign.stepViews) / 1000;
  const shannons = usdToShannons(amountUsd, ckbUsd);
  const base: Omit<Payout, "paymentHash" | "status" | "feeShannons" | "settleMs" | "error"> = {
    id: newId("pay"),
    clipId: clip.id,
    campaignId: campaign.id,
    userId: clip.userId,
    clipper: clip.clipper,
    fromViews: stepIndex * campaign.stepViews,
    toViews: (stepIndex + 1) * campaign.stepViews,
    amountUsd,
    amountCkb: shannonsToCkb(shannons),
    createdAt: Date.now(),
  };
  const t0 = Date.now();
  try {
    const sent = await keysend(BRAND_RPC, clip.payoutPubkey, shannons);
    const done = await waitForPayment(BRAND_RPC, sent.payment_hash);
    return {
      ...base,
      paymentHash: sent.payment_hash,
      status: done.status === "Success" ? "Success" : done.status === "Failed" ? "Failed" : "Inflight",
      feeShannons: Number(fromHex(done.fee)),
      settleMs: Date.now() - t0,
      createdAt: Date.now(),
      error: done.failed_error ?? null,
    };
  } catch (e) {
    return { ...base, paymentHash: "", status: "Failed", feeShannons: 0, settleMs: Date.now() - t0, error: String((e as Error).message || e) };
  }
}

async function tick() {
  const ckbUsd = await price();
  const nodes = await publishNodes();
  if (!nodes.brand.online) {
    log("brand node offline:", nodes.brand.error);
    return;
  }

  for (const clip of await listClips()) {
    if (!["pending", "live"].includes(clip.status)) continue;
    const campaign = await getCampaign(clip.campaignId);
    if (!campaign) continue;

    // 1. views
    if (clip.platform === "youtube") {
      try {
        const r = await readViews("youtube", clip.videoId);
        if (r) {
          const views = Math.max(clip.lastViews, r.views);
          if (clip.baselineViews === null) {
            await setClipViews(clip.id, views, { baseline: views, source: r.source, status: "live" });
            log("baseline", clip.clipper, clip.videoId, views);
            continue;
          }
          await setClipViews(clip.id, views, { source: r.source });
        }
      } catch (e) {
        log("view read failed", clip.id, (e as Error).message);
      }
    }

    // 2. pay each new 100-view step
    let c = (await getClip(clip.id))!;
    if (c.status !== "live" || c.baselineViews === null) continue;
    const earned = Math.floor(Math.max(0, c.lastViews - c.baselineViews) / campaign.stepViews);
    const stepUsd = (campaign.ratePer1kUsd * campaign.stepViews) / 1000;
    for (let i = 0; c.paidSteps < earned && i < MAX_STEPS_PER_TICK; i++) {
      if (c.earnedUsd + stepUsd > campaign.perClipCapUsd + 1e-9) {
        await setClipStatus(c.id, "capped");
        log("capped", c.clipper);
        break;
      }
      if ((await campaignSpent(campaign.id)) + stepUsd > campaign.budgetUsd + 1e-9) {
        await setClipStatus(c.id, "budget_out");
        log("budget used up", campaign.name);
        break;
      }
      const p = await payStep(c, campaign, ckbUsd, c.paidSteps);
      await recordPayout(p);
      log(p.status, c.clipper, `$${p.amountUsd.toFixed(2)}`, `${p.amountCkb.toFixed(1)} CKB`, `${p.settleMs}ms`, p.paymentHash.slice(0, 12), p.error ?? "");
      if (p.status !== "Success") break;
      c = (await getClip(c.id))!;
    }
  }
}

async function main() {
  log(`Tikly engine: brand ${BRAND_RPC}, clipper ${CLIPPER_RPC}, polling every ${POLL_MS / 1000}s`);
  for (;;) {
    try {
      await tick();
      await kvSet("engine", { lastTickAt: Date.now() });
    } catch (e) {
      log("tick error", (e as Error).message);
      await kvSet("engine", { lastTickAt: Date.now(), lastError: (e as Error).message }).catch(() => undefined);
    }
    await new Promise((r) => setTimeout(r, POLL_MS));
  }
}

main();

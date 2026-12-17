/*
 * Tikly payout engine.
 * Every POLL_MS it reads each live clip's view count, works out how many new 100-view
 * steps it has earned, and pays each step from the brand's Fiber node to the clipper's
 * Fiber node (keysend). Tikly never holds funds: the brand's node pays, the clipper's node receives.
 *
 *   npx tsx scripts/engine.ts
 */
import { readDb, updateDb, newId } from "../lib/db";
import { readViews } from "../lib/views";
import { fetchCkbUsd, usdToShannons, FALLBACK_CKB_USD } from "../lib/price";
import { BRAND_RPC, keysend, waitForPayment, fromHex, shannonsToCkb } from "../lib/fiber";
import type { Clip, Campaign, Payout } from "../lib/types";

const POLL_MS = Number(process.env.POLL_MS || 20000);
const MAX_STEPS_PER_TICK = Number(process.env.MAX_STEPS_PER_TICK || 20);
const PRICE_MS = 10 * 60 * 1000;

const log = (...a: unknown[]) => console.log(new Date().toISOString().slice(11, 19), ...a);

async function refreshPrice() {
  const db = await readDb();
  if (Date.now() - db.ckbUsdAt < PRICE_MS && db.ckbUsd > 0) return db.ckbUsd;
  const p = (await fetchCkbUsd()) ?? (db.ckbUsd || FALLBACK_CKB_USD);
  await updateDb((d) => {
    d.ckbUsd = p;
    d.ckbUsdAt = Date.now();
  });
  log("CKB/USD", p);
  return p;
}

const spentOn = (payouts: Payout[], campaignId: string) =>
  payouts.filter((p) => p.campaignId === campaignId && p.status === "Success").reduce((a, p) => a + p.amountUsd, 0);

async function payStep(clip: Clip, campaign: Campaign, ckbUsd: number, stepIndex: number): Promise<Payout> {
  const step = campaign.stepViews;
  const amountUsd = (campaign.ratePer1kUsd * step) / 1000;
  const shannons = usdToShannons(amountUsd, ckbUsd);
  const fromViews = stepIndex * step;
  const toViews = fromViews + step;
  const t0 = Date.now();
  try {
    const sent = await keysend(BRAND_RPC, clip.payoutPubkey, shannons);
    const done = await waitForPayment(BRAND_RPC, sent.payment_hash);
    return {
      id: newId("pay"),
      clipId: clip.id,
      campaignId: campaign.id,
      clipper: clip.clipper,
      fromViews,
      toViews,
      amountUsd,
      amountCkb: shannonsToCkb(shannons),
      paymentHash: sent.payment_hash,
      status: done.status === "Success" ? "Success" : done.status === "Failed" ? "Failed" : "Inflight",
      feeShannons: Number(fromHex(done.fee)),
      settleMs: Date.now() - t0,
      createdAt: Date.now(),
      error: done.failed_error,
    };
  } catch (e) {
    return {
      id: newId("pay"),
      clipId: clip.id,
      campaignId: campaign.id,
      clipper: clip.clipper,
      fromViews,
      toViews,
      amountUsd,
      amountCkb: shannonsToCkb(shannons),
      paymentHash: "",
      status: "Failed",
      feeShannons: 0,
      settleMs: Date.now() - t0,
      createdAt: Date.now(),
      error: String((e as Error).message || e),
    };
  }
}

async function tick() {
  const ckbUsd = await refreshPrice();
  const db = await readDb();

  for (const clip of db.clips) {
    if (clip.status === "paused" || clip.status === "capped" || clip.status === "budget_out") continue;
    const campaign = db.campaigns.find((c) => c.id === clip.campaignId);
    if (!campaign) continue;

    // 1. read views (YouTube automatically; other platforms are updated by a reviewer)
    let views = clip.lastViews;
    if (clip.platform === "youtube") {
      try {
        const r = await readViews("youtube", clip.videoId);
        if (r) views = Math.max(views, r.views);
      } catch (e) {
        log("view read failed", clip.id, (e as Error).message);
      }
    }
    await updateDb((d) => {
      const c = d.clips.find((x) => x.id === clip.id);
      if (!c) return;
      c.lastViews = views;
      c.lastCheckedAt = Date.now();
      const last = c.viewHistory[c.viewHistory.length - 1];
      if (!last || last.v !== views || Date.now() - last.t > 60000) c.viewHistory.push({ t: Date.now(), v: views });
      if (c.viewHistory.length > 500) c.viewHistory = c.viewHistory.slice(-500);
    });

    if (clip.status === "review") continue;

    // 2. pay every new 100-view step
    const earnedSteps = Math.floor(Math.max(0, views - clip.baselineViews) / campaign.stepViews);
    let paidSteps = clip.paidSteps;
    let n = 0;
    while (paidSteps < earnedSteps && n < MAX_STEPS_PER_TICK) {
      const fresh = await readDb();
      const c = fresh.clips.find((x) => x.id === clip.id)!;
      if (c.status !== "live") break;
      const stepUsd = (campaign.ratePer1kUsd * campaign.stepViews) / 1000;
      if (c.earnedUsd + stepUsd > campaign.perClipCapUsd + 1e-9) {
        await updateDb((d) => void (d.clips.find((x) => x.id === clip.id)!.status = "capped"));
        log("clip capped", clip.id);
        break;
      }
      if (spentOn(fresh.payouts, campaign.id) + stepUsd > campaign.budgetUsd + 1e-9) {
        await updateDb((d) => void (d.clips.find((x) => x.id === clip.id)!.status = "budget_out"));
        log("campaign budget used up", campaign.id);
        break;
      }
      const payout = await payStep(c, campaign, ckbUsd, paidSteps);
      await updateDb((d) => {
        d.payouts.push(payout);
        const cc = d.clips.find((x) => x.id === clip.id)!;
        if (payout.status === "Success") {
          cc.paidSteps += 1;
          cc.earnedUsd = Math.round((cc.earnedUsd + payout.amountUsd) * 1e6) / 1e6;
        }
      });
      log(payout.status, clip.clipper, `$${payout.amountUsd.toFixed(2)}`, `${payout.amountCkb.toFixed(2)} CKB`, `${payout.settleMs}ms`, payout.paymentHash.slice(0, 12), payout.error || "");
      if (payout.status !== "Success") break; // retry next tick
      paidSteps += 1;
      n += 1;
    }
  }

  await updateDb((d) => {
    d.engine = { lastTickAt: Date.now(), running: true };
  });
}

async function main() {
  log(`Tikly engine: brand node ${BRAND_RPC}, polling every ${POLL_MS / 1000}s`);
  for (;;) {
    try {
      await tick();
    } catch (e) {
      log("tick error", (e as Error).message);
      await updateDb((d) => {
        d.engine = { lastTickAt: Date.now(), running: true, lastError: (e as Error).message };
      }).catch(() => undefined);
    }
    await new Promise((r) => setTimeout(r, POLL_MS));
  }
}

main();

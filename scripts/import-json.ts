/*
 * One-off: imports the first local run (data/db.json: real Fiber payouts) into Postgres,
 * so payout history is kept when moving to the shared database.
 *   npx tsx scripts/import-json.ts
 */
import { promises as fs } from "fs";
import { ensureSchema, sql } from "../lib/db";

(async () => {
  await ensureSchema();
  const d = JSON.parse(await fs.readFile("data/db.json", "utf8"));
  for (const c of d.campaigns) {
    await sql`insert into campaigns (id, owner_id, name, brand, category, description, source_url, thumbnail, platforms, rate_per_1k_usd, step_views,
      budget_usd, per_clip_cap_usd, hashtag, min_seconds, created_at, funding_tx, channel_id)
      values (${c.id}, null, ${c.name}, ${c.brand}, ${c.category}, '', ${c.sourceUrl}, ${c.thumbnail}, ${sql.json(c.platforms)}, ${c.ratePer1kUsd}, ${c.stepViews},
      ${c.budgetUsd}, ${c.perClipCapUsd}, ${c.hashtag}, ${c.minSeconds}, ${c.createdAt}, ${c.fundingTx ?? null}, ${c.channelId ?? null}) on conflict do nothing`;
  }
  for (const k of d.clips) {
    await sql`insert into clips (id, campaign_id, user_id, clipper, payout_pubkey, payout_mode, url, platform, video_id, title, thumbnail, baseline_views,
      last_views, paid_steps, earned_usd, status, view_source, view_history, created_at, last_checked_at, note)
      values (${k.id}, ${k.campaignId}, null, ${k.clipper}, ${k.payoutPubkey}, 'tikly', ${k.url}, ${k.platform}, ${k.videoId}, ${k.title}, ${k.thumbnail},
      ${k.baselineViews}, ${k.lastViews}, ${k.paidSteps}, ${k.earnedUsd}, ${k.status === "live" ? "paused" : k.status}, ${k.viewSource},
      ${sql.json(k.viewHistory.slice(-300))}, ${k.createdAt}, ${k.lastCheckedAt}, 'first test run') on conflict do nothing`;
  }
  let n = 0;
  for (const p of d.payouts) {
    await sql`insert into payouts (id, clip_id, campaign_id, user_id, clipper, from_views, to_views, amount_usd, amount_ckb, payment_hash, status,
      fee_shannons, settle_ms, created_at, error) values (${p.id}, ${p.clipId}, ${p.campaignId}, null, ${p.clipper}, ${p.fromViews}, ${p.toViews},
      ${p.amountUsd}, ${p.amountCkb}, ${p.paymentHash}, ${p.status}, ${p.feeShannons}, ${p.settleMs}, ${p.createdAt}, ${p.error ?? null}) on conflict do nothing`;
    n++;
  }
  console.log(`imported ${d.campaigns.length} campaigns, ${d.clips.length} clips, ${n} payouts`);
  await sql.end();
})();

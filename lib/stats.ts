import { ensureSchema, sql } from "./db";

const n = (v: unknown) => Number(v ?? 0);

export async function globalStats() {
  await ensureSchema();
  const hour = Date.now() - 3600_000;
  const [r] = await sql`
    select count(*) filter (where status = 'Success') as total,
           count(*) filter (where status = 'Success' and created_at > ${hour}) as last_hour,
           coalesce(sum(amount_usd) filter (where status = 'Success'), 0) as paid,
           coalesce(avg(settle_ms) filter (where status = 'Success'), 0) as settle
    from payouts`;
  const [c] = await sql`select count(distinct user_id) as clippers, count(*) as clips from clips`;
  return {
    payoutsTotal: n(r.total),
    payoutsLastHour: n(r.last_hour),
    paidUsdTotal: n(r.paid),
    avgSettleMs: n(r.settle),
    clippers: n(c.clippers),
    clips: n(c.clips),
  };
}

export async function campaignStats() {
  await ensureSchema();
  const rows = await sql`
    select c.id,
      coalesce((select sum(amount_usd) from payouts p where p.campaign_id = c.id and p.status = 'Success'), 0) as spent,
      (select count(*) from payouts p where p.campaign_id = c.id and p.status = 'Success') as payouts,
      coalesce((select sum(greatest(0, k.last_views - coalesce(k.baseline_views, k.last_views))) from clips k where k.campaign_id = c.id), 0) as views,
      (select count(distinct k.clipper) from clips k where k.campaign_id = c.id) as clippers,
      (select count(*) from clips k where k.campaign_id = c.id) as clips
    from campaigns c`;
  const out: Record<string, { spentUsd: number; payouts: number; views: number; clippers: number; clips: number }> = {};
  for (const r of rows) out[r.id] = { spentUsd: n(r.spent), payouts: n(r.payouts), views: n(r.views), clippers: n(r.clippers), clips: n(r.clips) };
  return out;
}

export async function leaderboard(limit = 20) {
  await ensureSchema();
  return (
    await sql`
    select clipper, coalesce(max(u.avatar), null) as avatar, sum(k.earned_usd) as earned,
           sum(greatest(0, k.last_views - coalesce(k.baseline_views, k.last_views))) as views, count(*) as clips,
           sum(k.paid_steps) as payouts
    from clips k left join users u on u.id = k.user_id
    group by clipper order by earned desc limit ${limit}`
  ).map((r) => ({ clipper: r.clipper as string, avatar: r.avatar as string | null, earnedUsd: n(r.earned), views: n(r.views), clips: n(r.clips), payouts: n(r.payouts) }));
}

export async function userTotals(userId: string) {
  await ensureSchema();
  const day = new Date();
  day.setUTCHours(0, 0, 0, 0);
  const [r] = await sql`
    select coalesce(sum(amount_usd), 0) as total, coalesce(sum(amount_ckb), 0) as ckb,
      coalesce(sum(amount_usd) filter (where created_at >= ${day.getTime()}), 0) as today,
      count(*) as payouts, count(*) filter (where created_at >= ${day.getTime()}) as payouts_today,
      coalesce(sum(amount_usd) filter (where clip_id in (select id from clips where user_id = ${userId} and payout_mode = 'tikly')), 0) as tikly_wallet_usd,
      coalesce(sum(amount_ckb) filter (where clip_id in (select id from clips where user_id = ${userId} and payout_mode = 'tikly')), 0) as tikly_wallet_ckb
    from payouts where user_id = ${userId} and status = 'Success'`;
  return {
    totalUsd: n(r.total),
    totalCkb: n(r.ckb),
    todayUsd: n(r.today),
    payouts: n(r.payouts),
    payoutsToday: n(r.payouts_today),
    walletUsd: n(r.tikly_wallet_usd),
    walletCkb: n(r.tikly_wallet_ckb),
  };
}

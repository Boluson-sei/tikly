import postgres from "postgres";
import type { Campaign, Clip, ClipStatus, EngineStatus, Nodes, Payout, User } from "./types";

// One Postgres database shared by the web app (Vercel) and the payout engine (next to the Fiber nodes).
// Local dev: `npm run db` starts an embedded Postgres-compatible server (PGlite) on :5433.
const url = process.env.DATABASE_URL || process.env.POSTGRES_URL || "postgres://postgres:postgres@127.0.0.1:5433/postgres";
const local = /127\.0\.0\.1|localhost/.test(url);

const g = globalThis as unknown as { __tiklySql?: postgres.Sql; __tiklySchema?: Promise<void> };
export const sql = g.__tiklySql ?? (g.__tiklySql = postgres(url, { ssl: local ? false : "require", max: local ? 1 : 5, idle_timeout: local ? 0 : 20, prepare: !local, onnotice: () => {} }));

export const newId = (p: string) => p + "_" + Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-3);

export function ensureSchema() {
  return (g.__tiklySchema ??= (async () => {
    await sql.unsafe(`
      create table if not exists users (
        id text primary key, kind text not null, email text, name text not null, avatar text,
        ckb_address text, wallet_identity text unique, google_sub text unique,
        handle text unique, payout_mode text not null default 'tikly', payout_pubkey text,
        created_at bigint not null);
      create table if not exists campaigns (
        id text primary key, owner_id text, name text not null, brand text not null, category text not null,
        description text not null default '', source_url text not null default '', thumbnail text not null default '',
        platforms jsonb not null, rate_per_1k_usd double precision not null, step_views int not null default 100,
        budget_usd double precision not null, per_clip_cap_usd double precision not null, hashtag text not null default '',
        min_seconds int not null default 0, created_at bigint not null, funding_tx text, channel_id text);
      create table if not exists clips (
        id text primary key, campaign_id text not null, user_id text, clipper text not null, payout_pubkey text not null,
        payout_mode text not null default 'tikly', url text not null, platform text not null, video_id text not null,
        title text not null, thumbnail text not null default '', baseline_views bigint, last_views bigint not null default 0,
        paid_steps int not null default 0, earned_usd double precision not null default 0, status text not null,
        view_source text not null, view_history jsonb not null default '[]', created_at bigint not null,
        last_checked_at bigint not null default 0, note text);
      create index if not exists clips_user on clips(user_id);
      create table if not exists payouts (
        id text primary key, clip_id text not null, campaign_id text not null, user_id text, clipper text not null,
        from_views bigint not null, to_views bigint not null, amount_usd double precision not null,
        amount_ckb double precision not null, payment_hash text not null, status text not null,
        fee_shannons bigint not null default 0, settle_ms int not null default 0, created_at bigint not null, error text);
      create index if not exists payouts_user on payouts(user_id, created_at);
      create index if not exists payouts_campaign on payouts(campaign_id, created_at);
      create index if not exists payouts_created on payouts(created_at);
      create table if not exists kv (key text primary key, value jsonb not null);
    `);
  })());
}

// ---------- row mappers ----------
type Row = Record<string, any>;
const n = (v: unknown) => (v === null || v === undefined ? 0 : Number(v));

const toUser = (r: Row): User => ({
  id: r.id,
  kind: r.kind,
  email: r.email,
  name: r.name,
  avatar: r.avatar,
  ckbAddress: r.ckb_address,
  handle: r.handle,
  payoutMode: r.payout_mode,
  payoutPubkey: r.payout_pubkey,
  createdAt: n(r.created_at),
});
const toCampaign = (r: Row): Campaign => ({
  id: r.id,
  ownerId: r.owner_id,
  name: r.name,
  brand: r.brand,
  category: r.category,
  description: r.description,
  sourceUrl: r.source_url,
  thumbnail: r.thumbnail,
  platforms: r.platforms,
  ratePer1kUsd: n(r.rate_per_1k_usd),
  stepViews: n(r.step_views),
  budgetUsd: n(r.budget_usd),
  perClipCapUsd: n(r.per_clip_cap_usd),
  hashtag: r.hashtag,
  minSeconds: n(r.min_seconds),
  createdAt: n(r.created_at),
  fundingTx: r.funding_tx,
  channelId: r.channel_id,
});
const toClip = (r: Row): Clip => ({
  id: r.id,
  campaignId: r.campaign_id,
  userId: r.user_id,
  clipper: r.clipper,
  payoutPubkey: r.payout_pubkey,
  payoutMode: r.payout_mode,
  url: r.url,
  platform: r.platform,
  videoId: r.video_id,
  title: r.title,
  thumbnail: r.thumbnail,
  baselineViews: r.baseline_views === null ? null : n(r.baseline_views),
  lastViews: n(r.last_views),
  paidSteps: n(r.paid_steps),
  earnedUsd: n(r.earned_usd),
  status: r.status,
  viewSource: r.view_source,
  viewHistory: r.view_history ?? [],
  createdAt: n(r.created_at),
  lastCheckedAt: n(r.last_checked_at),
  note: r.note,
});
const toPayout = (r: Row): Payout => ({
  id: r.id,
  clipId: r.clip_id,
  campaignId: r.campaign_id,
  userId: r.user_id,
  clipper: r.clipper,
  fromViews: n(r.from_views),
  toViews: n(r.to_views),
  amountUsd: n(r.amount_usd),
  amountCkb: n(r.amount_ckb),
  paymentHash: r.payment_hash,
  status: r.status,
  feeShannons: n(r.fee_shannons),
  settleMs: n(r.settle_ms),
  createdAt: n(r.created_at),
  error: r.error,
});

// ---------- users ----------
export async function getUser(id: string) {
  await ensureSchema();
  const [r] = await sql`select * from users where id = ${id}`;
  return r ? toUser(r) : null;
}

export async function upsertGoogleUser(p: { sub: string; email: string; name: string; avatar: string | null }) {
  await ensureSchema();
  const [r] = await sql`
    insert into users (id, kind, email, name, avatar, google_sub, created_at)
    values (${newId("usr")}, 'google', ${p.email}, ${p.name}, ${p.avatar}, ${p.sub}, ${Date.now()})
    on conflict (google_sub) do update set email = excluded.email, name = excluded.name, avatar = excluded.avatar
    returning *`;
  return toUser(r);
}

export async function upsertWalletUser(p: { identity: string; address: string }) {
  await ensureSchema();
  const short = p.address.slice(0, 8) + "…" + p.address.slice(-4);
  const [r] = await sql`
    insert into users (id, kind, name, ckb_address, wallet_identity, created_at)
    values (${newId("usr")}, 'ckb', ${short}, ${p.address}, ${p.identity}, ${Date.now()})
    on conflict (wallet_identity) do update set ckb_address = excluded.ckb_address
    returning *`;
  return toUser(r);
}

export async function updateUser(id: string, p: { handle?: string; payoutMode?: "tikly" | "own"; payoutPubkey?: string | null; name?: string }) {
  await ensureSchema();
  const u = await getUser(id);
  if (!u) throw new Error("User not found");
  const handle = p.handle ?? u.handle;
  if (handle) {
    const [taken] = await sql`select id from users where lower(handle) = lower(${handle}) and id <> ${id}`;
    if (taken) throw new Error("That handle is taken.");
  }
  const [r] = await sql`
    update users set handle = ${handle}, payout_mode = ${p.payoutMode ?? u.payoutMode},
      payout_pubkey = ${p.payoutPubkey === undefined ? u.payoutPubkey : p.payoutPubkey}, name = ${p.name ?? u.name}
    where id = ${id} returning *`;
  return toUser(r);
}

// ---------- campaigns ----------
export async function listCampaigns() {
  await ensureSchema();
  return (await sql`select * from campaigns order by created_at desc`).map(toCampaign);
}
export async function getCampaign(id: string) {
  await ensureSchema();
  const [r] = await sql`select * from campaigns where id = ${id}`;
  return r ? toCampaign(r) : null;
}
export async function insertCampaign(c: Campaign) {
  await ensureSchema();
  await sql`insert into campaigns ${sql({
    id: c.id,
    owner_id: c.ownerId,
    name: c.name,
    brand: c.brand,
    category: c.category,
    description: c.description,
    source_url: c.sourceUrl,
    thumbnail: c.thumbnail,
    platforms: sql.json(c.platforms),
    rate_per_1k_usd: c.ratePer1kUsd,
    step_views: c.stepViews,
    budget_usd: c.budgetUsd,
    per_clip_cap_usd: c.perClipCapUsd,
    hashtag: c.hashtag,
    min_seconds: c.minSeconds,
    created_at: c.createdAt,
    funding_tx: c.fundingTx,
    channel_id: c.channelId,
  } as any)}`;
}

// ---------- clips ----------
export async function listClips(where?: { userId?: string; campaignId?: string }) {
  await ensureSchema();
  if (where?.userId) return (await sql`select * from clips where user_id = ${where.userId} order by created_at desc`).map(toClip);
  if (where?.campaignId) return (await sql`select * from clips where campaign_id = ${where.campaignId} order by earned_usd desc`).map(toClip);
  return (await sql`select * from clips order by created_at desc`).map(toClip);
}
export async function getClip(id: string) {
  await ensureSchema();
  const [r] = await sql`select * from clips where id = ${id}`;
  return r ? toClip(r) : null;
}
export async function clipExists(campaignId: string, platform: string, videoId: string) {
  await ensureSchema();
  const [r] = await sql`select 1 from clips where campaign_id = ${campaignId} and platform = ${platform} and video_id = ${videoId}`;
  return !!r;
}
export async function insertClip(c: Clip) {
  await ensureSchema();
  await sql`insert into clips ${sql({
    id: c.id,
    campaign_id: c.campaignId,
    user_id: c.userId,
    clipper: c.clipper,
    payout_pubkey: c.payoutPubkey,
    payout_mode: c.payoutMode,
    url: c.url,
    platform: c.platform,
    video_id: c.videoId,
    title: c.title,
    thumbnail: c.thumbnail,
    baseline_views: c.baselineViews,
    last_views: c.lastViews,
    paid_steps: c.paidSteps,
    earned_usd: c.earnedUsd,
    status: c.status,
    view_source: c.viewSource,
    view_history: sql.json(c.viewHistory),
    created_at: c.createdAt,
    last_checked_at: c.lastCheckedAt,
    note: c.note,
  } as any)}`;
}
export async function setClipViews(id: string, views: number, opts: { baseline?: number; source?: string; status?: ClipStatus } = {}) {
  await ensureSchema();
  const c = await getClip(id);
  if (!c) return;
  const hist = c.viewHistory;
  const last = hist[hist.length - 1];
  if (!last || last.v !== views || Date.now() - last.t > 60000) hist.push({ t: Date.now(), v: views });
  await sql`update clips set last_views = ${views}, last_checked_at = ${Date.now()},
    view_history = ${sql.json(hist.slice(-300))},
    baseline_views = coalesce(baseline_views, ${opts.baseline ?? null}),
    view_source = coalesce(${opts.source ?? null}, view_source),
    status = coalesce(${opts.status ?? null}, status)
    where id = ${id}`;
}
export async function setClipStatus(id: string, status: ClipStatus, note?: string | null) {
  await ensureSchema();
  await sql`update clips set status = ${status}, note = coalesce(${note ?? null}, note) where id = ${id}`;
}

// ---------- payouts ----------
export async function recordPayout(p: Payout) {
  await ensureSchema();
  await sql.begin(async (tx) => {
    await tx`insert into payouts ${tx({
      id: p.id,
      clip_id: p.clipId,
      campaign_id: p.campaignId,
      user_id: p.userId,
      clipper: p.clipper,
      from_views: p.fromViews,
      to_views: p.toViews,
      amount_usd: p.amountUsd,
      amount_ckb: p.amountCkb,
      payment_hash: p.paymentHash,
      status: p.status,
      fee_shannons: p.feeShannons,
      settle_ms: p.settleMs,
      created_at: p.createdAt,
      error: p.error,
    } as any)}`;
    if (p.status === "Success") await tx`update clips set paid_steps = paid_steps + 1, earned_usd = earned_usd + ${p.amountUsd} where id = ${p.clipId}`;
  });
}
export async function listPayouts(where: { userId?: string; campaignId?: string } = {}, limit = 50) {
  await ensureSchema();
  if (where.userId) return (await sql`select * from payouts where user_id = ${where.userId} order by created_at desc limit ${limit}`).map(toPayout);
  if (where.campaignId) return (await sql`select * from payouts where campaign_id = ${where.campaignId} order by created_at desc limit ${limit}`).map(toPayout);
  return (await sql`select * from payouts order by created_at desc limit ${limit}`).map(toPayout);
}
export async function campaignSpent(campaignId: string) {
  const [r] = await sql`select coalesce(sum(amount_usd),0) as s from payouts where campaign_id = ${campaignId} and status = 'Success'`;
  return n(r.s);
}
export async function spendSeries(campaignId: string) {
  await ensureSchema();
  return (await sql`select created_at, amount_usd from payouts where campaign_id = ${campaignId} and status = 'Success' order by created_at`).map((r) => ({
    t: n(r.created_at),
    v: n(r.amount_usd),
  }));
}

// ---------- key/value (engine status, node snapshot, price) ----------
export async function kvGet<T>(key: string): Promise<T | null> {
  await ensureSchema();
  const [r] = await sql`select value from kv where key = ${key}`;
  return r ? (r.value as T) : null;
}
export async function kvSet(key: string, value: unknown) {
  await ensureSchema();
  await sql`insert into kv (key, value) values (${key}, ${sql.json(value as any)}) on conflict (key) do update set value = excluded.value`;
}
export const getNodes = () => kvGet<Nodes>("nodes");
export const getEngine = () => kvGet<EngineStatus>("engine");
export const getPrice = async () => (await kvGet<{ usd: number; at: number }>("ckb_usd"))?.usd ?? 0.0013;

import { readDb, isReplay } from "./db";
import { BRAND_RPC, CLIPPER_RPC, nodeSummary, type NodeSummary } from "./fiber";
import type { Db } from "./types";

export type NodeView = NodeSummary;

export type State = Db & {
  mode: "live" | "replay";
  now: number;
  nodes: { brand: NodeView; clipper: NodeView } | null;
  stats: {
    payoutsLastHour: number;
    payoutsTotal: number;
    paidUsdTotal: number;
    avgSettleMs: number;
    avgViewsToMoneyS: number;
  };
  campaignStats: Record<string, { spentUsd: number; payouts: number; views: number; clippers: number; clips: number }>;
};

export async function getState(): Promise<State> {
  const db = await readDb();
  const replay = isReplay();
  const now = replay ? Math.max(db.engine.lastTickAt, ...db.payouts.map((p) => p.createdAt), 0) : Date.now();
  const ok = db.payouts.filter((p) => p.status === "Success");
  const lastHour = ok.filter((p) => now - p.createdAt < 3600_000);
  const avgSettleMs = ok.length ? ok.slice(-200).reduce((a, p) => a + p.settleMs, 0) / Math.min(ok.length, 200) : 0;
  const nodes = replay
    ? (db as Db & { nodes?: State["nodes"] }).nodes ?? null
    : { brand: await nodeSummary(BRAND_RPC), clipper: await nodeSummary(CLIPPER_RPC) };
  const campaignStats: State["campaignStats"] = {};
  for (const c of db.campaigns) {
    const clips = db.clips.filter((x) => x.campaignId === c.id);
    const pays = ok.filter((p) => p.campaignId === c.id);
    campaignStats[c.id] = {
      spentUsd: pays.reduce((a, p) => a + p.amountUsd, 0),
      payouts: pays.length,
      views: clips.reduce((a, x) => a + Math.max(0, x.lastViews - x.baselineViews), 0),
      clippers: new Set(clips.map((x) => x.clipper)).size,
      clips: clips.length,
    };
  }
  return {
    ...db,
    campaignStats,
    payouts: db.payouts.slice(-3000),
    mode: replay ? "replay" : "live",
    now,
    nodes,
    stats: {
      payoutsLastHour: lastHour.length,
      payoutsTotal: ok.length,
      paidUsdTotal: ok.reduce((a, p) => a + p.amountUsd, 0),
      avgSettleMs,
      // views are polled every POLL_MS; worst case wait is one poll plus settle time
      avgViewsToMoneyS: Math.round((Number(process.env.POLL_MS || 20000) / 2 + avgSettleMs) / 1000),
    },
  };
}

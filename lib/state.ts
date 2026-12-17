import { getEngine, getNodes, getPrice, listCampaigns, listPayouts } from "./db";
import { campaignStats, globalStats, leaderboard } from "./stats";
import type { Campaign, EngineStatus, Nodes, Payout } from "./types";

// Public state for the marketplace, landing page and live feed.
export type PublicPayout = Omit<Payout, "userId" | "error">;
export type State = {
  now: number;
  ckbUsd: number;
  campaigns: Campaign[];
  campaignStats: Awaited<ReturnType<typeof campaignStats>>;
  payouts: PublicPayout[];
  stats: Awaited<ReturnType<typeof globalStats>>;
  leaderboard: Awaited<ReturnType<typeof leaderboard>>;
  nodes: Nodes | null;
  engine: EngineStatus | null;
};

export async function getState(): Promise<State> {
  const [campaigns, cs, payouts, stats, lb, nodes, engine, ckbUsd] = await Promise.all([
    listCampaigns(),
    campaignStats(),
    listPayouts({}, 40),
    globalStats(),
    leaderboard(10),
    getNodes(),
    getEngine(),
    getPrice(),
  ]);
  return {
    now: Date.now(),
    ckbUsd,
    campaigns,
    campaignStats: cs,
    payouts: payouts.map(({ userId: _u, error: _e, ...p }) => p),
    stats,
    leaderboard: lb,
    nodes,
    engine,
  };
}

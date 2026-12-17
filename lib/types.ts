export type Platform = "youtube" | "tiktok" | "instagram" | "x";

export type User = {
  id: string;
  kind: "google" | "ckb";
  email: string | null;
  name: string;
  avatar: string | null;
  ckbAddress: string | null;
  handle: string | null;
  payoutMode: "tikly" | "own";
  payoutPubkey: string | null; // own Fiber node id when payoutMode = "own"
  createdAt: number;
};

export type Campaign = {
  id: string;
  ownerId: string | null;
  name: string;
  brand: string;
  category: string;
  description: string;
  sourceUrl: string;
  thumbnail: string;
  platforms: Platform[];
  ratePer1kUsd: number;
  stepViews: number;
  budgetUsd: number;
  perClipCapUsd: number;
  hashtag: string;
  minSeconds: number;
  createdAt: number;
  fundingTx: string | null;
  channelId: string | null;
};

export type ClipStatus = "pending" | "live" | "capped" | "review" | "paused" | "budget_out";
export type ViewSource = "youtube_api" | "youtube_page" | "reviewer";

export type Clip = {
  id: string;
  campaignId: string;
  userId: string | null;
  clipper: string;
  payoutPubkey: string;
  payoutMode: "tikly" | "own";
  url: string;
  platform: Platform;
  videoId: string;
  title: string;
  thumbnail: string;
  baselineViews: number | null; // null until the engine takes the first reading
  lastViews: number;
  paidSteps: number;
  earnedUsd: number;
  status: ClipStatus;
  viewSource: ViewSource;
  viewHistory: { t: number; v: number }[];
  createdAt: number;
  lastCheckedAt: number;
  note: string | null;
};

export type Payout = {
  id: string;
  clipId: string;
  campaignId: string;
  userId: string | null;
  clipper: string;
  fromViews: number;
  toViews: number;
  amountUsd: number;
  amountCkb: number;
  paymentHash: string;
  status: "Success" | "Failed" | "Inflight";
  feeShannons: number;
  settleMs: number;
  createdAt: number;
  error: string | null;
};

export type NodeSummary = {
  online: boolean;
  pubkey: string;
  version: string;
  channels: number;
  localCkb: number;
  remoteCkb: number;
  fundingTxs: string[];
  error?: string;
};

export type Nodes = { brand: NodeSummary; clipper: NodeSummary; at: number };
export type EngineStatus = { lastTickAt: number; lastError?: string };

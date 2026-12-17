export type Platform = "youtube" | "tiktok" | "instagram" | "x";

export type Campaign = {
  id: string;
  name: string;
  brand: string;
  category: string;
  sourceUrl: string;
  thumbnail: string;
  platforms: Platform[];
  ratePer1kUsd: number; // what the brand pays per 1,000 views
  stepViews: number; // views per payout (100 by default)
  budgetUsd: number;
  perClipCapUsd: number;
  hashtag: string;
  minSeconds: number;
  createdAt: number;
  // proof that the budget exists: the brand's Fiber channel and its funding tx on CKB
  fundingTx?: string;
  channelId?: string;
};

export type ClipStatus = "live" | "capped" | "review" | "paused" | "budget_out";
export type ViewSource = "youtube_api" | "youtube_page" | "reviewer";

export type Clip = {
  id: string;
  campaignId: string;
  clipper: string; // handle
  payoutPubkey: string; // clipper's Fiber node id
  url: string;
  platform: Platform;
  videoId: string;
  title: string;
  thumbnail: string;
  baselineViews: number; // views when submitted: only new views are paid
  lastViews: number;
  paidSteps: number;
  earnedUsd: number;
  status: ClipStatus;
  viewSource: ViewSource;
  viewHistory: { t: number; v: number }[];
  createdAt: number;
  lastCheckedAt: number;
  note?: string;
};

export type Payout = {
  id: string;
  clipId: string;
  campaignId: string;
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
  error?: string;
};

export type Db = {
  campaigns: Campaign[];
  clips: Clip[];
  payouts: Payout[];
  ckbUsd: number;
  ckbUsdAt: number;
  engine: { lastTickAt: number; running: boolean; lastError?: string };
};

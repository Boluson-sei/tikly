import { currentUser, unauthorized } from "@/lib/auth";
import { getNodes, insertCampaign, newId } from "@/lib/db";
import { detectPlatform } from "@/lib/platforms";
import { readMeta } from "@/lib/views";
import type { Campaign, Platform } from "@/lib/types";

const PLATFORMS: Platform[] = ["youtube", "tiktok", "instagram", "x"];
// Testnet: campaigns are funded from the Tikly brand wallet (a real Fiber node), so keep budgets modest.
const MAX_BUDGET_USD = 200;

export async function POST(req: Request) {
  const user = await currentUser();
  if (!user) return unauthorized();
  const b = await req.json();
  const name = String(b.name || "").trim();
  const ratePer1kUsd = Number(b.ratePer1kUsd);
  const budgetUsd = Number(b.budgetUsd);
  if (!name || !(ratePer1kUsd > 0) || !(budgetUsd > 0)) return Response.json({ error: "Name, rate and budget are required." }, { status: 400 });
  if (budgetUsd > MAX_BUDGET_USD) return Response.json({ error: `On testnet, budgets are limited to $${MAX_BUDGET_USD}.` }, { status: 400 });

  // Proof the budget exists: the brand wallet's live Fiber channel and its funding transaction on CKB,
  // as last reported by the payout engine running next to the brand's Fiber node.
  const nodes = await getNodes();
  if (!nodes?.brand?.online || Date.now() - nodes.at > 5 * 60_000) return Response.json({ error: "The brand wallet (Fiber node) is offline right now." }, { status: 503 });
  const fundingTx = nodes.brand.fundingTxs[0];
  if (!fundingTx) return Response.json({ error: "No funded Fiber channel found for the brand wallet." }, { status: 400 });

  const sourceUrl = String(b.sourceUrl || "");
  const det = detectPlatform(sourceUrl);
  const meta = det ? await readMeta(det.platform, sourceUrl) : {};

  const campaign: Campaign = {
    id: newId("cmp"),
    ownerId: user.id,
    name: name.slice(0, 90),
    brand: String(b.brand || user.name).trim().slice(0, 60),
    category: String(b.category || "Brand"),
    description: String(b.description || "").slice(0, 600),
    sourceUrl,
    thumbnail: String(b.thumbnail || meta.thumbnail || ""),
    platforms: (Array.isArray(b.platforms) ? b.platforms : PLATFORMS).filter((p: Platform) => PLATFORMS.includes(p)),
    ratePer1kUsd,
    stepViews: 100,
    budgetUsd,
    perClipCapUsd: Number(b.perClipCapUsd) > 0 ? Math.min(Number(b.perClipCapUsd), budgetUsd) : budgetUsd,
    hashtag: String(b.hashtag || "").slice(0, 40),
    minSeconds: Number(b.minSeconds) || 0,
    createdAt: Date.now(),
    fundingTx,
    channelId: null,
  };
  if (!campaign.platforms.length) return Response.json({ error: "Pick at least one platform." }, { status: 400 });
  await insertCampaign(campaign);
  return Response.json(campaign);
}

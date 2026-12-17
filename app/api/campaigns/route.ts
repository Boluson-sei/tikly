import { updateDb, newId, isReplay } from "@/lib/db";
import { BRAND_RPC, listChannels, outpointTx } from "@/lib/fiber";
import { detectPlatform } from "@/lib/platforms";
import { readMeta } from "@/lib/views";
import type { Campaign, Platform } from "@/lib/types";

const PLATFORMS: Platform[] = ["youtube", "tiktok", "instagram", "x"];

export async function POST(req: Request) {
  if (isReplay()) return Response.json({ error: "This hosted demo is read-only. Run Tikly locally to launch campaigns." }, { status: 403 });
  const b = await req.json();
  const name = String(b.name || "").trim();
  const ratePer1kUsd = Number(b.ratePer1kUsd);
  const budgetUsd = Number(b.budgetUsd);
  if (!name || !(ratePer1kUsd > 0) || !(budgetUsd > 0)) return Response.json({ error: "Name, rate and budget are required." }, { status: 400 });

  // Proof the budget exists: the brand's live Fiber channel and its funding transaction on CKB.
  let fundingTx: string | undefined;
  let channelId: string | undefined;
  try {
    const chans = (await listChannels(BRAND_RPC)).filter((c) => c.state.state_name === "ChannelReady");
    chans.sort((a, b) => Number(BigInt(b.local_balance) - BigInt(a.local_balance)));
    if (chans[0]) {
      fundingTx = outpointTx(chans[0].channel_outpoint);
      channelId = chans[0].channel_id;
    }
  } catch {
    return Response.json({ error: "Brand wallet (Fiber node) is offline." }, { status: 503 });
  }
  if (!fundingTx) return Response.json({ error: "No funded Fiber channel found for the brand wallet." }, { status: 400 });

  const sourceUrl = String(b.sourceUrl || "");
  const det = detectPlatform(sourceUrl);
  const meta = det ? await readMeta(det.platform, sourceUrl) : {};

  const campaign: Campaign = {
    id: newId("cmp"),
    name,
    brand: String(b.brand || "Unnamed brand").trim(),
    category: String(b.category || "Brand"),
    sourceUrl,
    thumbnail: String(b.thumbnail || meta.thumbnail || ""),
    platforms: (Array.isArray(b.platforms) ? b.platforms : PLATFORMS).filter((p: Platform) => PLATFORMS.includes(p)),
    ratePer1kUsd,
    stepViews: Math.max(10, Number(b.stepViews) || 100),
    budgetUsd,
    perClipCapUsd: Number(b.perClipCapUsd) > 0 ? Number(b.perClipCapUsd) : budgetUsd,
    hashtag: String(b.hashtag || ""),
    minSeconds: Number(b.minSeconds) || 0,
    createdAt: Date.now(),
    fundingTx,
    channelId,
  };
  await updateDb((db) => void db.campaigns.push(campaign));
  return Response.json(campaign);
}

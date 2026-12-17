import { currentUser, unauthorized } from "@/lib/auth";
import { clipExists, getCampaign, getNodes, insertClip, newId } from "@/lib/db";
import { detectPlatform } from "@/lib/platforms";
import { readMeta } from "@/lib/views";
import type { Clip } from "@/lib/types";

export async function POST(req: Request) {
  const user = await currentUser();
  if (!user) return unauthorized();
  if (!user.handle) return Response.json({ error: "Set your clipper handle in Settings first." }, { status: 400 });
  const b = await req.json();
  const url = String(b.url || "").trim();
  const det = detectPlatform(url);
  if (!det) return Response.json({ error: "Paste a TikTok, YouTube, Instagram or X link." }, { status: 400 });

  const campaign = await getCampaign(String(b.campaignId));
  if (!campaign) return Response.json({ error: "Campaign not found." }, { status: 404 });
  if (!campaign.platforms.includes(det.platform)) return Response.json({ error: `This campaign doesn't accept ${det.platform} clips.` }, { status: 400 });
  if (await clipExists(campaign.id, det.platform, det.videoId)) return Response.json({ error: "That clip is already in this campaign." }, { status: 409 });

  // Where payouts go: the clipper's own Fiber node, or their Tikly wallet (a Tikly-run Fiber node, credited per user).
  let payoutPubkey = user.payoutPubkey;
  if (user.payoutMode !== "own") {
    const nodes = await getNodes();
    payoutPubkey = nodes?.clipper?.pubkey ?? null;
  }
  if (!payoutPubkey) return Response.json({ error: "Payout wallet unavailable. Check Settings." }, { status: 400 });

  const meta = await readMeta(det.platform, url);
  const clip: Clip = {
    id: newId("clp"),
    campaignId: campaign.id,
    userId: user.id,
    clipper: user.handle,
    payoutPubkey,
    payoutMode: user.payoutMode,
    url,
    platform: det.platform,
    videoId: det.videoId,
    title: (meta.title || `${user.handle}'s clip`).slice(0, 120),
    thumbnail: meta.thumbnail || (det.platform === "youtube" ? `https://i.ytimg.com/vi/${det.videoId}/hqdefault.jpg` : campaign.thumbnail),
    baselineViews: null, // the engine takes the first reading: only views after joining are paid
    lastViews: 0,
    paidSteps: 0,
    earnedUsd: 0,
    // YouTube views are read automatically; TikTok / Instagram / X wait for reviewer-verified counts.
    status: det.platform === "youtube" ? "pending" : "review",
    viewSource: det.platform === "youtube" ? "youtube_page" : "reviewer",
    viewHistory: [],
    createdAt: Date.now(),
    lastCheckedAt: 0,
    note: null,
  };
  await insertClip(clip);
  return Response.json(clip);
}

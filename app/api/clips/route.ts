import { updateDb, newId, isReplay, readDb } from "@/lib/db";
import { detectPlatform } from "@/lib/platforms";
import { readViews, readMeta } from "@/lib/views";
import type { Clip } from "@/lib/types";

export async function POST(req: Request) {
  if (isReplay()) return Response.json({ error: "This hosted demo is read-only. Run Tikly locally to submit clips." }, { status: 403 });
  const b = await req.json();
  const url = String(b.url || "").trim();
  const clipper = String(b.clipper || "").trim().replace(/^@/, "");
  const payoutPubkey = String(b.payoutPubkey || "").trim();
  const det = detectPlatform(url);
  if (!det) return Response.json({ error: "Paste a TikTok, YouTube, Instagram or X link." }, { status: 400 });
  if (!clipper) return Response.json({ error: "Add your handle." }, { status: 400 });
  if (!/^0[23][0-9a-f]{64}$/i.test(payoutPubkey)) return Response.json({ error: "Payout wallet must be a Fiber node ID (66 hex characters)." }, { status: 400 });

  const db = await readDb();
  const campaign = db.campaigns.find((c) => c.id === b.campaignId);
  if (!campaign) return Response.json({ error: "Campaign not found." }, { status: 404 });
  if (!campaign.platforms.includes(det.platform)) return Response.json({ error: `This campaign doesn't accept ${det.platform} clips.` }, { status: 400 });
  if (db.clips.some((c) => c.campaignId === campaign.id && c.platform === det.platform && c.videoId === det.videoId))
    return Response.json({ error: "That clip is already in this campaign." }, { status: 409 });

  let views = 0;
  let source: Clip["viewSource"] = "reviewer";
  let title: string | undefined;
  let thumbnail: string | undefined;
  if (det.platform === "youtube") {
    const r = await readViews("youtube", det.videoId).catch(() => null);
    if (!r) return Response.json({ error: "Couldn't read that YouTube video's views. Is it public?" }, { status: 400 });
    views = r.views;
    source = r.source;
    title = r.title;
    thumbnail = r.thumbnail;
  } else {
    const m = await readMeta(det.platform, url);
    title = m.title;
    thumbnail = m.thumbnail;
  }

  const clip: Clip = {
    id: newId("clp"),
    campaignId: campaign.id,
    clipper,
    payoutPubkey,
    url,
    platform: det.platform,
    videoId: det.videoId,
    title: title || `${clipper}'s clip`,
    thumbnail: thumbnail || campaign.thumbnail,
    baselineViews: views, // only views after submission are paid
    lastViews: views,
    paidSteps: 0,
    earnedUsd: 0,
    // YouTube views are read automatically; other platforms wait for a reviewer to enter verified views.
    status: det.platform === "youtube" ? "live" : "review",
    viewSource: source,
    viewHistory: [{ t: Date.now(), v: views }],
    createdAt: Date.now(),
    lastCheckedAt: Date.now(),
  };
  await updateDb((d) => void d.clips.push(clip));
  return Response.json(clip);
}

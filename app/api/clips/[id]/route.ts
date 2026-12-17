import { currentUser, unauthorized } from "@/lib/auth";
import { getCampaign, getClip, setClipStatus, setClipViews } from "@/lib/db";

// Campaign-owner (reviewer) actions:
//  { views }  -> record platform-reported views (TikTok / Instagram / X). The first reading is the baseline.
//  { status: "paused" | "live", note } -> pause a clip (e.g. suspicious views) or resume payouts
export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const user = await currentUser();
  if (!user) return unauthorized();
  const { id } = await ctx.params;
  const clip = await getClip(id);
  if (!clip) return Response.json({ error: "Clip not found" }, { status: 404 });
  const campaign = await getCampaign(clip.campaignId);
  if (!campaign || campaign.ownerId !== user.id) return Response.json({ error: "Only the campaign owner can review clips." }, { status: 403 });
  const b = await req.json();

  if (b.views !== undefined) {
    const v = Math.floor(Number(b.views));
    if (!(v >= 0) || v < clip.lastViews) return Response.json({ error: `Views can only go up (currently ${clip.lastViews}).` }, { status: 400 });
    const first = clip.baselineViews === null;
    await setClipViews(id, v, { baseline: first ? v : undefined, source: "reviewer", status: clip.status === "review" && !first ? "live" : undefined });
    if (first) await setClipStatus(id, "live");
  }
  if (b.status) {
    if (!["paused", "live"].includes(b.status)) return Response.json({ error: "Bad status" }, { status: 400 });
    await setClipStatus(id, b.status, b.note ? String(b.note).slice(0, 120) : null);
  }
  return Response.json(await getClip(id));
}

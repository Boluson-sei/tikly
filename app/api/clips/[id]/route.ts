import { updateDb, isReplay } from "@/lib/db";
import type { ClipStatus } from "@/lib/types";

// Reviewer actions from the brand dashboard:
//  { views: number }  -> record platform-reported views (TikTok / Instagram / X) and set the clip live
//  { status: "paused" | "live" } -> pause (e.g. suspicious views) or resume payouts
export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  if (isReplay()) return Response.json({ error: "This hosted demo is read-only." }, { status: 403 });
  const { id } = await ctx.params;
  const b = await req.json();
  try {
    const clip = await updateDb((db) => {
      const c = db.clips.find((x) => x.id === id);
      if (!c) throw new Error("Clip not found");
      if (b.views !== undefined) {
        const v = Math.floor(Number(b.views));
        if (!(v >= c.lastViews)) throw new Error(`Views can only go up (currently ${c.lastViews}).`);
        if (c.viewSource === "reviewer" && c.lastViews === 0 && c.viewHistory.length <= 1) {
          // first reviewer reading becomes the baseline: views before joining aren't paid
          c.baselineViews = b.baseline ? v : 0;
        }
        c.lastViews = v;
        c.viewHistory.push({ t: Date.now(), v });
        if (c.status === "review") c.status = "live";
      }
      if (b.status) {
        const s = b.status as ClipStatus;
        if (!["paused", "live"].includes(s)) throw new Error("Bad status");
        c.status = s;
        c.note = b.note ? String(b.note) : c.note;
      }
      return c;
    });
    return Response.json(clip);
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 400 });
  }
}

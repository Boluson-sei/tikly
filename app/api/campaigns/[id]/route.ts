import { connection } from "next/server";
import { currentUser } from "@/lib/auth";
import { campaignSpent, getCampaign, listClips, listPayouts, spendSeries } from "@/lib/db";

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  await connection();
  const { id } = await ctx.params;
  const campaign = await getCampaign(id);
  if (!campaign) return Response.json({ error: "Not found" }, { status: 404 });
  const user = await currentUser();
  const [clips, payouts, spent, series] = await Promise.all([listClips({ campaignId: id }), listPayouts({ campaignId: id }, 40), campaignSpent(id), spendSeries(id)]);
  const isOwner = !!user && user.id === campaign.ownerId;
  return Response.json(
    {
      campaign,
      isOwner,
      spentUsd: spent,
      series,
      clips: clips.map((c) => ({ ...c, payoutPubkey: isOwner ? c.payoutPubkey : undefined, userId: undefined })),
      payouts: payouts.map(({ userId: _u, ...p }) => p),
    },
    { headers: { "cache-control": "no-store" } },
  );
}

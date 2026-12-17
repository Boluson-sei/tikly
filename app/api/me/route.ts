import { connection } from "next/server";
import { currentUser, unauthorized } from "@/lib/auth";
import { getNodes, getPrice, listClips, listPayouts, updateUser } from "@/lib/db";
import { userTotals } from "@/lib/stats";

export async function GET() {
  await connection();
  const user = await currentUser();
  if (!user) return Response.json({ user: null });
  const [clips, payouts, totals, nodes, ckbUsd] = await Promise.all([listClips({ userId: user.id }), listPayouts({ userId: user.id }, 60), userTotals(user.id), getNodes(), getPrice()]);
  return Response.json(
    { user, clips, payouts, totals, ckbUsd, tiklyWalletNode: nodes?.clipper?.pubkey ?? null },
    { headers: { "cache-control": "no-store" } },
  );
}

export async function PATCH(req: Request) {
  const user = await currentUser();
  if (!user) return unauthorized();
  const b = await req.json();
  const handle = b.handle !== undefined ? String(b.handle).trim().replace(/^@/, "") : undefined;
  if (handle !== undefined && !/^[a-zA-Z0-9_.]{3,24}$/.test(handle)) return Response.json({ error: "Handle: 3–24 letters, numbers, _ or ." }, { status: 400 });
  const payoutMode = b.payoutMode === "own" ? "own" : b.payoutMode === "tikly" ? "tikly" : undefined;
  const payoutPubkey = b.payoutPubkey !== undefined ? String(b.payoutPubkey).trim() || null : undefined;
  if ((payoutMode ?? user.payoutMode) === "own" && !/^0[23][0-9a-f]{64}$/i.test(payoutPubkey ?? user.payoutPubkey ?? ""))
    return Response.json({ error: "Your Fiber node ID must be 66 hex characters (starts with 02 or 03)." }, { status: 400 });
  try {
    return Response.json(await updateUser(user.id, { handle, payoutMode, payoutPubkey, name: b.name ? String(b.name).slice(0, 60) : undefined }));
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 400 });
  }
}

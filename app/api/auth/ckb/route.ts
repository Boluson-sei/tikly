import { ccc } from "@ckb-ccc/core";
import { setSession, sign, verify } from "@/lib/auth";
import { upsertWalletUser } from "@/lib/db";

// CKB wallet sign-in.
// GET  -> a one-time challenge (message + signed token, valid 5 minutes)
// POST -> { token, address, signature: { signature, identity, signType } }: verified with CCC, then a session is set.
export async function GET() {
  const nonce = crypto.randomUUID();
  const message = `Sign in to Tikly\n\nThis signature proves you own this wallet. It costs nothing and sends no transaction.\n\nNonce: ${nonce}`;
  return Response.json({ message, token: await sign({ nonce, message }, "5m") });
}

export async function POST(req: Request) {
  const b = await req.json();
  const t = await verify<{ nonce: string; message: string }>(String(b.token || ""));
  if (!t) return Response.json({ error: "Sign-in request expired. Try again." }, { status: 400 });
  const sig = b.signature;
  if (!sig?.signature || !sig?.identity || sig?.signType === undefined) return Response.json({ error: "Missing signature." }, { status: 400 });
  let ok = false;
  try {
    ok = await ccc.Signer.verifyMessage(t.message, sig as ccc.Signature);
  } catch {
    ok = false;
  }
  if (!ok) return Response.json({ error: "Signature check failed." }, { status: 401 });
  const address = String(b.address || "");
  const user = await upsertWalletUser({ identity: `${sig.signType}:${sig.identity}`, address });
  await setSession(user.id);
  return Response.json({ ok: true, next: user.handle ? "/dashboard" : "/settings?welcome=1" });
}

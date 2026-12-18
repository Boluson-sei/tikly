import { cookies } from "next/headers";
import { setSession, verify } from "@/lib/auth";
import { upsertGoogleUser } from "@/lib/db";

const env = (k: string) => (process.env[k] || "").trim();

export async function GET(req: Request) {
  const u = new URL(req.url);
  const origin = u.origin;
  const fail = (e: string, detail?: string) =>
    Response.redirect(`${origin}/signin?error=${e}${detail ? `&detail=${encodeURIComponent(detail)}` : ""}`, 302);
  if (u.searchParams.get("error")) return fail("google_denied", u.searchParams.get("error")!);
  const code = u.searchParams.get("code");
  const state = u.searchParams.get("state");
  const jar = await cookies();
  const saved = await verify<{ state: string }>(jar.get("tikly_oauth")?.value || "");
  jar.delete("tikly_oauth");
  if (!code || !state || !saved || saved.state !== state) return fail("google_state");

  const tok = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: env("GOOGLE_CLIENT_ID"),
      client_secret: env("GOOGLE_CLIENT_SECRET"),
      redirect_uri: `${origin}/api/auth/google/callback`,
      grant_type: "authorization_code",
    }),
  }).then((r) => r.json());
  if (!tok.access_token) {
    console.error("google token exchange failed", tok.error, tok.error_description, "redirect_uri", `${origin}/api/auth/google/callback`);
    return fail("google_token", tok.error);
  }

  const info = await fetch("https://openidconnect.googleapis.com/v1/userinfo", { headers: { authorization: `Bearer ${tok.access_token}` } }).then((r) => r.json());
  if (!info.sub || !info.email) return fail("google_profile");

  const user = await upsertGoogleUser({ sub: info.sub, email: info.email, name: info.name || info.email.split("@")[0], avatar: info.picture || null });
  await setSession(user.id);
  return Response.redirect(`${origin}${user.handle ? "/dashboard" : "/settings?welcome=1"}`, 302);
}

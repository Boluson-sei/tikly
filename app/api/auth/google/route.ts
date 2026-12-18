import { cookies } from "next/headers";
import { sign } from "@/lib/auth";

// Starts "Sign in with Google" (OAuth 2.0 authorization code flow).
export async function GET(req: Request) {
  const id = (process.env.GOOGLE_CLIENT_ID || "").trim();
  const origin = new URL(req.url).origin;
  if (!id) return Response.redirect(`${origin}/signin?error=google_not_configured`, 302);
  const state = crypto.randomUUID();
  (await cookies()).set("tikly_oauth", await sign({ state }, "10m"), { httpOnly: true, sameSite: "lax", path: "/", maxAge: 600, secure: origin.startsWith("https") });
  const p = new URLSearchParams({
    client_id: id,
    redirect_uri: `${origin}/api/auth/google/callback`,
    response_type: "code",
    scope: "openid email profile",
    state,
    prompt: "select_account",
  });
  return Response.redirect(`https://accounts.google.com/o/oauth2/v2/auth?${p}`, 302);
}

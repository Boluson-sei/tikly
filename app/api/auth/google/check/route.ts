// TEMPORARY diagnostic: sends Google a dummy code with the configured client.
// "invalid_grant" = client ID/secret are valid; "invalid_client"/"unauthorized_client" = they are not.
import { connection } from "next/server";
export async function GET(req: Request) {
  await connection();
  const origin = new URL(req.url).origin;
  const id = (process.env.GOOGLE_CLIENT_ID || "").trim();
  const secret = (process.env.GOOGLE_CLIENT_SECRET || "").trim();
  const r = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ code: "dummy", client_id: id, client_secret: secret, redirect_uri: `${origin}/api/auth/google/callback`, grant_type: "authorization_code" }),
  }).then((x) => x.json());
  return Response.json({
    google: r.error,
    idLooksRight: /\.apps\.googleusercontent\.com$/.test(id),
    idHadWhitespace: (process.env.GOOGLE_CLIENT_ID || "") !== id,
    secretLength: secret.length,
    secretHadWhitespace: (process.env.GOOGLE_CLIENT_SECRET || "") !== secret,
    secretPrefix: secret.slice(0, 6),
  });
}

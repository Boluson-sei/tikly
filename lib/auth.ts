import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { getUser } from "./db";

const COOKIE = "tikly_session";
const secret = () => new TextEncoder().encode(process.env.AUTH_SECRET || "dev-only-secret-change-me-dev-only-secret");

export async function sign(payload: Record<string, unknown>, ttl: string) {
  return new SignJWT(payload).setProtectedHeader({ alg: "HS256" }).setIssuedAt().setExpirationTime(ttl).sign(secret());
}

export async function verify<T = Record<string, unknown>>(token: string): Promise<T | null> {
  try {
    return (await jwtVerify(token, secret())).payload as T;
  } catch {
    return null;
  }
}

export async function setSession(userId: string) {
  const jar = await cookies();
  jar.set(COOKIE, await sign({ uid: userId }, "30d"), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
}

export async function clearSession() {
  (await cookies()).delete(COOKIE);
}

export async function currentUser() {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  const p = await verify<{ uid: string }>(token);
  return p ? getUser(p.uid) : null;
}

export const unauthorized = () => Response.json({ error: "Sign in first." }, { status: 401 });

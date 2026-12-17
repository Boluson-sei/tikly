import type { Platform } from "./types";

export function detectPlatform(url: string): { platform: Platform; videoId: string } | null {
  let u: URL;
  try {
    u = new URL(url.trim());
  } catch {
    return null;
  }
  const host = u.hostname.replace(/^www\.|^m\./, "");
  if (host === "youtu.be") return { platform: "youtube", videoId: u.pathname.slice(1).split("/")[0] };
  if (host.endsWith("youtube.com")) {
    const shorts = u.pathname.match(/^\/(shorts|live|embed)\/([\w-]{6,})/);
    if (shorts) return { platform: "youtube", videoId: shorts[2] };
    const v = u.searchParams.get("v");
    if (v) return { platform: "youtube", videoId: v };
  }
  if (host.endsWith("tiktok.com")) {
    const m = u.pathname.match(/\/video\/(\d+)/);
    return { platform: "tiktok", videoId: m ? m[1] : u.pathname };
  }
  if (host.endsWith("instagram.com")) {
    const m = u.pathname.match(/\/(reel|reels|p)\/([\w-]+)/);
    return { platform: "instagram", videoId: m ? m[2] : u.pathname };
  }
  if (host === "x.com" || host.endsWith("twitter.com")) {
    const m = u.pathname.match(/\/status\/(\d+)/);
    return { platform: "x", videoId: m ? m[1] : u.pathname };
  }
  return null;
}

export const platformLabel: Record<Platform, string> = {
  youtube: "YouTube Shorts",
  tiktok: "TikTok",
  instagram: "Instagram Reels",
  x: "X",
};

import type { Platform, ViewSource } from "./types";

// Reads a clip's public view count.
// - YouTube: YouTube Data API v3 (videos.list, part=statistics) when YOUTUBE_API_KEY is set,
//   otherwise the public watch page's viewCount field.
// - TikTok / Instagram / X: their view APIs need the clipper's OAuth or paid access, so in this
//   version a reviewer enters the platform-reported views (shown as "Reviewer-verified" in the UI).

export type ViewRead = { views: number; source: ViewSource; title?: string; thumbnail?: string };

export async function readViews(platform: Platform, videoId: string): Promise<ViewRead | null> {
  if (platform !== "youtube") return null;
  const key = process.env.YOUTUBE_API_KEY;
  if (key) {
    const r = await fetch(
      `https://www.googleapis.com/youtube/v3/videos?part=statistics,snippet&id=${encodeURIComponent(videoId)}&key=${key}`,
      { signal: AbortSignal.timeout(10000), cache: "no-store" },
    );
    const j = await r.json();
    const item = j.items?.[0];
    if (item) {
      return {
        views: Number(item.statistics.viewCount || 0),
        source: "youtube_api",
        title: item.snippet?.title,
        thumbnail: item.snippet?.thumbnails?.high?.url || item.snippet?.thumbnails?.default?.url,
      };
    }
  }
  const r = await fetch(`https://www.youtube.com/watch?v=${encodeURIComponent(videoId)}&hl=en`, {
    headers: { "accept-language": "en-US,en;q=0.9", "user-agent": "Mozilla/5.0 (compatible; TiklyViewReader/0.1)" },
    signal: AbortSignal.timeout(10000),
    cache: "no-store",
  });
  const html = await r.text();
  const m = html.match(/"viewCount":"(\d+)"/) || html.match(/"viewCount":\{"simpleText":"([\d,]+)/);
  if (!m) return null;
  const t = html.match(/<meta name="title" content="([^"]*)"/);
  return {
    views: Number(m[1].replace(/,/g, "")),
    source: "youtube_page",
    title: t ? decodeHtml(t[1]) : undefined,
    thumbnail: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
  };
}

function decodeHtml(s: string) {
  return s.replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">");
}

// oEmbed gives title + thumbnail without keys for TikTok and YouTube.
export async function readMeta(platform: Platform, url: string): Promise<{ title?: string; thumbnail?: string }> {
  const endpoints: Partial<Record<Platform, string>> = {
    tiktok: `https://www.tiktok.com/oembed?url=${encodeURIComponent(url)}`,
    youtube: `https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(url)}`,
  };
  const ep = endpoints[platform];
  if (!ep) return {};
  try {
    const r = await fetch(ep, { signal: AbortSignal.timeout(8000) });
    const j = await r.json();
    return { title: j.title, thumbnail: j.thumbnail_url };
  } catch {
    return {};
  }
}

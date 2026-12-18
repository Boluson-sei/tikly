/*
 * Seeds testnet demo data: a "Tikly Studio" demo brand with four campaigns and four demo clipper accounts,
 * each with a public YouTube Short as a stand-in clip (so views move and real Fiber payouts flow).
 *   node --env-file=.env.local --import tsx scripts/seed-demo.ts
 */
import { ensureSchema, getNodes, insertCampaign, insertClip, sql } from "../lib/db";
import type { Campaign, Clip, Platform } from "../lib/types";

const ALL: Platform[] = ["tiktok", "youtube", "instagram", "x"];
const now = Date.now();

const campaigns: Omit<Campaign, "fundingTx" | "channelId" | "createdAt" | "ownerId">[] = [
  {
    id: "cmp_gaming",
    name: "Clip the wildest gaming & challenge moments",
    brand: "Tikly Studio (testnet demo)",
    category: "Gaming",
    description: "Cut the most hype 20–45s moments: clutch plays, fails, reactions. Vertical 9:16, burned-in captions, no watermarks from other apps.",
    sourceUrl: "https://www.youtube.com/@IShowSpeed/shorts",
    thumbnail: "/covers/gaming.svg",
    platforms: ALL,
    ratePer1kUsd: 1,
    stepViews: 100,
    budgetUsd: 40,
    perClipCapUsd: 15,
    hashtag: "#tiklygaming",
    minSeconds: 15,
  },
  {
    id: "cmp_podcast",
    name: "Podcast hot takes: 30-second highlights",
    brand: "Tikly Studio (testnet demo)",
    category: "Podcast",
    description: "Find the single strongest opinion in each episode and make it stand alone in under 30 seconds. Hook in the first 2 seconds.",
    sourceUrl: "",
    thumbnail: "/covers/podcast.svg",
    platforms: ["tiktok", "youtube", "instagram"],
    ratePer1kUsd: 2,
    stepViews: 100,
    budgetUsd: 30,
    perClipCapUsd: 10,
    hashtag: "#hottakes",
    minSeconds: 10,
  },
  {
    id: "cmp_music",
    name: "Dance drop: make the hook go viral",
    brand: "Tikly Studio (testnet demo)",
    category: "Music",
    description: "Use the chorus as the sound. Dance, lip-sync or edits all count. Tag the song in the caption.",
    sourceUrl: "",
    thumbnail: "/covers/music.svg",
    platforms: ["tiktok", "instagram", "youtube"],
    ratePer1kUsd: 1.5,
    stepViews: 100,
    budgetUsd: 30,
    perClipCapUsd: 10,
    hashtag: "#dancedrop",
    minSeconds: 7,
  },
  {
    id: "cmp_tech",
    name: "Tech in 60 seconds: explain it simply",
    brand: "Tikly Studio (testnet demo)",
    category: "Tech",
    description: "Turn long explainers into 60-second clips anyone can follow. Clear captions, one idea per clip.",
    sourceUrl: "",
    thumbnail: "/covers/tech.svg",
    platforms: ALL,
    ratePer1kUsd: 3,
    stepViews: 100,
    budgetUsd: 30,
    perClipCapUsd: 10,
    hashtag: "#techin60",
    minSeconds: 20,
  },
];

// demo clippers and the public Shorts standing in for their clips
const clippers = [
  { handle: "ada_clips", campaign: "cmp_gaming", video: "W9N2kSPHOZ4" },
  { handle: "kofi_cuts", campaign: "cmp_gaming", video: "BtNgo9Udogs" },
  { handle: "mira.edits", campaign: "cmp_tech", video: "cKf7LsoA_6o" },
  { handle: "jay_shorts", campaign: "cmp_podcast", video: "eWpr7qU8hJs" },
];

(async () => {
  await ensureSchema();
  const nodes = await getNodes();
  if (!nodes?.brand?.fundingTxs?.length || !nodes.clipper?.pubkey) throw new Error("Start the engine first (it publishes the Fiber node info).");
  const fundingTx = nodes.brand.fundingTxs[0];

  await sql`insert into users (id, kind, name, handle, created_at) values ('usr_tikly_studio', 'ckb', 'Tikly Studio', 'tiklystudio', ${now}) on conflict (id) do nothing`;
  for (const [i, c] of campaigns.entries()) {
    await sql`delete from campaigns where id = ${c.id}`;
    await insertCampaign({ ...c, ownerId: "usr_tikly_studio", createdAt: now - (campaigns.length - i) * 60_000, fundingTx, channelId: null });
  }
  for (const k of clippers) {
    const uid = "usr_demo_" + k.handle.replace(/\W/g, "");
    await sql`insert into users (id, kind, name, handle, created_at) values (${uid}, 'ckb', ${k.handle}, ${k.handle}, ${now}) on conflict (id) do nothing`;
    const clip: Clip = {
      id: "clp_" + uid.slice(9) + "_" + k.campaign.slice(4),
      campaignId: k.campaign,
      userId: uid,
      clipper: k.handle,
      payoutPubkey: nodes.clipper.pubkey,
      payoutMode: "tikly",
      url: `https://www.youtube.com/shorts/${k.video}`,
      platform: "youtube",
      videoId: k.video,
      title: `${k.handle} · demo clip`,
      thumbnail: `https://i.ytimg.com/vi/${k.video}/hqdefault.jpg`,
      baselineViews: null,
      lastViews: 0,
      paidSteps: 0,
      earnedUsd: 0,
      status: "pending",
      viewSource: "youtube_page",
      viewHistory: [],
      createdAt: now,
      lastCheckedAt: 0,
      note: "Demo clip (public Short as stand-in)",
    };
    await sql`delete from clips where id = ${clip.id}`;
    await insertClip(clip);
  }
  console.log(`seeded ${campaigns.length} campaigns, ${clippers.length} demo clips (funding tx ${fundingTx.slice(0, 12)}…)`);
  await sql.end();
})();

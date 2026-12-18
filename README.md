# Tikly — every 100 views, paid

**Tikly is a clipping platform that pays clippers every 100 views, in seconds, in any country, over [Fiber Network](https://www.fiber.world/).**

Live: **https://tikly-ten.vercel.app** · Built for *Show Me the Use Case: Fiber Network Product Hackathon* (Nervos Community Catalyst, Dec 2026).

Brands and creators run clipping campaigns: they pay people to cut short clips of their content and post them on TikTok, YouTube Shorts, Instagram Reels and X, at a rate per 1,000 views. Today clippers wait for the campaign to end (or for payout rounds every ~10 days), can't cash out at all in countries without Stripe, and sometimes find the budget pool already empty. Tikly turns the rate into a stream of small payments: at $2 per 1,000 views the clipper receives **$0.20 for every 100 new views**, a few seconds after the views land.

That only works because Fiber payments are instant and almost free. A 20-cent card or PayPal payout is uneconomic; an on-chain transaction every 100 views is too slow and costly. In our runs each Fiber payout settled in **~0.28 s with a 0 fee** (direct channel). The first live test alone made 921 payouts.

---

## What you can do on the site

- **Sign in** with Google or a CKB wallet (JoyID, UniSat, MetaMask, OKX… via CCC). Wallet sign-in signs a one-time message that the server verifies (`app/api/auth/ckb/route.ts`); no transaction is sent.
- **Clippers**: pick a handle and payout wallet (`/settings`), browse campaigns, submit clip links, and watch their own earnings, clips and payouts update live (`/dashboard`).
- **Brands**: launch a campaign in four steps (`/brand/new`), see paid views, spend, cost per 1K and every payout (`/brand/[id]`), enter verified TikTok/Instagram/X views and pause suspicious clips.
- **Everyone**: marketplace with filters, campaign pages with budget proof, a leaderboard, and a live payout feed where each row expands to the Fiber payment ID and settle time.

## How it works

```
                      Vercel (Next.js)            Neon Postgres
 Clippers / brands ──► web app + API  ◄────────►  users, campaigns, clips, payouts
                                                      ▲
                                                      │
 Brand's Fiber node ◄── payout engine ────────────────┘   (runs next to the Fiber nodes)
        │   keysend every 100 views
        ▼
 Clipper's Fiber node (own node, or the Tikly Wallet node)
```

1. **Budget proof.** Every campaign is backed by a funded Fiber channel; its funding transaction on CKB is linked on the campaign page (`app/api/campaigns/route.ts`).
2. **Views.** The engine reads YouTube view counts (YouTube Data API v3 if `YOUTUBE_API_KEY` is set, otherwise the public count). The first reading is the baseline: only new views are paid.
3. **Payouts.** For each new 100-view step the engine sends a Fiber **keysend** from the brand node to the clip's payout node and waits for `Success` (`scripts/engine.ts`, `lib/fiber.ts`). Per-clip caps and campaign budgets stop payouts automatically.
4. **Tikly never takes the brand's money**: the brand node pays the clipper's node directly.

## What works today vs. what is not built yet

| Part | Status |
|---|---|
| Fiber payouts every 100 views (keysend) | **Real**, fnn v0.10.1 nodes on CKB testnet. Payment IDs in every feed. |
| Budget proof | **Real** funding tx of the brand's channel, linked to the CKB testnet explorer. |
| Google and CKB-wallet sign-in, per-user dashboards | **Real**. |
| YouTube view counts | **Real**, read automatically. |
| TikTok / Instagram / X view counts | **Reviewer-entered** by the campaign owner from the platform's count. Their APIs need the clipper's OAuth (TikTok Display API, Instagram Graph API) or paid access (X); official connectors are next. |
| Campaign funding wallet | On testnet, campaigns are funded from Tikly's brand Fiber node. Connecting a brand's own node/wallet is next. |
| Tikly Wallet | Payouts for clippers without a node land on Tikly's Fiber node and are credited per account. Withdrawal to the clipper's own node is not built yet; clippers can already choose "my own Fiber node" for self-custody. |
| Demo data | "Tikly Studio (testnet demo)" campaigns and the demo clippers (ada_clips, kofi_cuts, mira.edits, jay_shorts) use public YouTube Shorts as stand-in clips so views move and payouts flow. |
| Uptime | The Fiber nodes and payout engine run on our machine; if it is offline the site shows "payouts paused" and catches up when it returns. |
| USD amounts | Converted at the live CKB/USD mainnet price (CoinGecko). Testnet CKB has no value. |

## Run it

```bash
npm install
# .env.local: DATABASE_URL (Postgres/Neon), AUTH_SECRET, GOOGLE_CLIENT_ID/SECRET (optional), FIBER_BRAND_RPC, FIBER_CLIPPER_RPC
npm run dev       # web app
npm run engine    # payout engine, next to the Fiber nodes
```

Fiber setup we used (Windows, fnn v0.10.1 from the official release): two nodes, `brand` (RPC 127.0.0.1:8227) and `clipper` (RPC 127.0.0.1:8237) with the testnet config, funded from the [Pudge faucet](https://faucet.nervos.org/), `connect_peer` then `open_channel` brand → clipper (100k CKB channels; the clipper auto-accepts).

`scripts/seed-demo.ts` creates the demo campaigns; `scripts/import-json.ts` imported the first live test run.

## Code map

- `scripts/engine.ts` — payout engine (views → 100-view steps → Fiber keysend; publishes node balances)
- `lib/fiber.ts` — Fiber JSON-RPC client (`send_payment` keysend, `get_payment`, `list_channels`, `node_info`)
- `lib/db.ts`, `lib/stats.ts` — Postgres schema and queries; `lib/auth.ts` — sessions
- `app/api/*` — auth (Google, CKB wallet), me, campaigns, clips, live state
- `app/*` — landing, campaigns, campaign page, dashboard, settings, brand pages, leaderboard, how-it-works

## Roadmap

1. Clipper wallets without running a node (hosted LSP or `@nervosnetwork/fiber-js` in the browser) and withdrawals from the Tikly Wallet.
2. Official view connectors for TikTok, Instagram, X and YouTube Analytics (owner-verified views).
3. Brands fund from their own Fiber node or wallet; stablecoin (RUSD) campaigns.
4. Fraud scoring on view curves; multi-hop routing through public Fiber nodes.
5. Revenue: 5% fee on payouts (current clipping marketplaces take ~10%).

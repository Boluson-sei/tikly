# Tikly — every 100 views, paid

**Tikly pays clippers every 100 views, in seconds, in any country, over [Fiber Network](https://www.fiber.world/).**

Brands and creators run clipping campaigns: they pay people to cut short clips of their content and post them on TikTok, YouTube Shorts, Instagram Reels and X, at a rate per 1,000 views. Today clippers wait for the campaign to end (or for weekly payout rounds), can't cash out at all in countries without Stripe, and sometimes find the budget pool already empty. Tikly turns the rate into a stream of tiny payments: at $2 per 1,000 views, the clipper receives **$0.20 for every 100 new views**, wallet to wallet, a few seconds after the views land.

That only works because Fiber payments are instant and cost almost nothing. A card or PayPal payout of 20 cents is uneconomic; an on-chain payment per 100 views is too slow and too costly. On Fiber, each payout in our runs settled in **~0.3 s with a 0 fee** (direct channel).

Built for *Show Me the Use Case: Fiber Network Product Hackathon* (Nervos Community Catalyst, Dec 2026).

---

## How it works

```
 Brand's Fiber node ──(payment channel, funded on CKB)──► Clipper's Fiber node
        ▲                                                        │
        │ keysend every 100 views                                │ live balance
        │                                                        ▼
 Tikly payout engine ◄── view counts (YouTube / reviewer) ── Tikly web app
```

1. **Brand locks the budget.** The brand pays from its own Fiber node. The channel's funding transaction on CKB is shown on every campaign as proof the money exists (`app/api/campaigns/route.ts:24`). Tikly never holds funds.
2. **Clipper submits a clip** (TikTok / YouTube / Instagram / X link) and the Fiber node ID that should receive payouts. Only views after submission count (`app/api/clips/route.ts`, `baselineViews`).
3. **The payout engine** (`scripts/engine.ts`) polls each clip's views, works out how many new 100-view steps it earned (`scripts/engine.ts:114`) and pays each step with a Fiber **keysend** from the brand node to the clipper node (`lib/fiber.ts:52`), then waits for `Success` via `get_payment`.
4. Caps: per-clip cap and campaign budget stop payouts automatically; a brand can flag suspicious views and pause a clip.
5. The clipper dashboard shows earnings ticking up, a live payout feed (each row expands to the payment ID and settle time) and the **live balance of the receiving Fiber node**.

## What works today vs. what is mocked

| Part | Status |
|---|---|
| Fiber payments brand → clipper (keysend, 100-view steps) | **Real**, Fiber v0.10.1 nodes on CKB testnet (Pudge). Payment hashes in the feed. |
| Budget proof | **Real**: funding tx of the brand's channel, linked to the CKB testnet explorer. |
| YouTube Shorts view counts | **Real**: YouTube Data API v3 when `YOUTUBE_API_KEY` is set, otherwise the public watch-page count (`lib/views.ts`). |
| TikTok / Instagram / X view counts | **Reviewer-entered**: their view APIs need the clipper's OAuth (TikTok Display API, Instagram Graph API) or paid access (X). The brand dashboard has a "verified views" input; payouts then run the same way. Official connectors are next on the roadmap. |
| Clips in the demo campaign | Public YouTube Shorts used as **stand-in clips** (so views move during the demo); clipper handles are demo names. |
| Clipper wallet | One demo Fiber node receives for all demo clippers. Any clipper can paste their own Fiber node ID instead. |
| USD amounts | Converted at the live CKB/USD mainnet price (CoinGecko). Testnet CKB has no value. |
| Accounts / login | Not built: the clipper's handle and payout node are kept in the browser. |
| Hosted demo | Read-only **recording of a real local run** (`data/snapshot.json`): real payouts, real payment IDs, real funding tx. Creating campaigns and clips needs the local setup below because payouts are sent by the brand's own Fiber node. |

## Run it locally

Requirements: Node 20+, two Fiber nodes (fnn v0.10.1) on testnet with a channel between them.

```bash
npm install
cp .env.example .env.local   # optional: YOUTUBE_API_KEY, node RPC URLs
npm run dev                  # web app on :3000
npm run engine               # payout engine (polls every 20 s by default)
```

Fiber setup we used (Windows, fnn v0.10.1 from the official release):
- two nodes, `brand` (RPC 127.0.0.1:8227, P2P 8228) and `clipper` (RPC 127.0.0.1:8237, P2P 8238), config copied from `config/testnet/config.yml`;
- both funded from the [Pudge faucet](https://faucet.nervos.org/);
- `connect_peer` brand → clipper, then `open_channel` with 100,000 CKB (clipper auto-accepts).

Env vars: `FIBER_BRAND_RPC`, `FIBER_CLIPPER_RPC`, `YOUTUBE_API_KEY`, `POLL_MS`, `MAX_STEPS_PER_TICK`, `TIKLY_MODE=replay` (hosted recording).

`npm run snapshot` saves the current live state to `data/snapshot.json` for the hosted demo.

## Code map

- `scripts/engine.ts` — payout engine (views → 100-view steps → Fiber keysend)
- `lib/fiber.ts` — Fiber JSON-RPC client (`send_payment`, `get_payment`, `list_channels`, `node_info`)
- `lib/views.ts` — view readers; `lib/platforms.ts` — link parsing for the 4 platforms
- `app/api/*` — campaigns, clips, reviewer actions, live state
- `app/*` — landing (from the Google Stitch design), marketplace, campaign page, clipper dashboard, brand dashboard

## Roadmap

1. Clipper onboarding without running a node: hosted LSP wallet or `@nervosnetwork/fiber-js` in the browser.
2. Official view connectors: TikTok Display API, Instagram Graph API, X API, YouTube Analytics (OAuth, owner-verified views).
3. Stablecoin campaigns (RUSD over Fiber) so amounts stay in dollars.
4. Fraud scoring on view curves; multi-hop routing through public Fiber nodes so brand and clipper need no direct channel.
5. Revenue: 5% fee on payouts (current clipping marketplaces take ~10%).

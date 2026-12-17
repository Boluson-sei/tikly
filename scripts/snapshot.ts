/*
 * Saves the current live state (real campaigns, clips, Fiber payouts and node balances)
 * to data/snapshot.json. The hosted demo (TIKLY_MODE=replay) serves this file read-only.
 *
 *   npx tsx scripts/snapshot.ts
 */
import { promises as fs } from "fs";
import { readDb, SNAPSHOT_PATH } from "../lib/db";
import { BRAND_RPC, CLIPPER_RPC, nodeSummary } from "../lib/fiber";

(async () => {
  const db = await readDb();
  const nodes = { brand: await nodeSummary(BRAND_RPC), clipper: await nodeSummary(CLIPPER_RPC) };
  const snap = { ...db, nodes, recordedAt: Date.now() };
  await fs.writeFile(SNAPSHOT_PATH, JSON.stringify(snap));
  const ok = db.payouts.filter((p) => p.status === "Success");
  console.log(`snapshot: ${db.campaigns.length} campaigns, ${db.clips.length} clips, ${ok.length} successful payouts -> ${SNAPSHOT_PATH}`);
})();

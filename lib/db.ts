import { promises as fs } from "fs";
import path from "path";
import type { Db } from "./types";

// Runtime data lives in data/db.json (git-ignored). The hosted demo reads
// data/snapshot.json, a copy of a real local run, and refuses writes.
const DATA_DIR = path.join(process.cwd(), "data");
const DB_FILE = path.join(DATA_DIR, "db.json");
const SNAPSHOT_FILE = path.join(DATA_DIR, "snapshot.json");

export const isReplay = () => process.env.TIKLY_MODE === "replay";

const empty = (): Db => ({
  campaigns: [],
  clips: [],
  payouts: [],
  ckbUsd: 0,
  ckbUsdAt: 0,
  engine: { lastTickAt: 0, running: false },
});

export async function readDb(): Promise<Db> {
  if (isReplay()) {
    // bundled at build time so the hosted (serverless) demo always has it
    const snap = (await import("../data/snapshot.json")).default as unknown as Partial<Db>;
    return { ...empty(), ...snap };
  }
  try {
    return { ...empty(), ...JSON.parse(await fs.readFile(DB_FILE, "utf8")) };
  } catch {
    return empty();
  }
}

export const SNAPSHOT_PATH = SNAPSHOT_FILE;

let chain: Promise<unknown> = Promise.resolve();
const LOCK_DIR = path.join(DATA_DIR, ".lock");

// Cross-process lock (web server + payout engine): mkdir is atomic. Stale locks expire after 10 s.
async function acquireLock() {
  for (let i = 0; ; i++) {
    try {
      await fs.mkdir(LOCK_DIR);
      return;
    } catch {
      const st = await fs.stat(LOCK_DIR).catch(() => null);
      if (st && Date.now() - st.mtimeMs > 10000) await fs.rm(LOCK_DIR, { recursive: true, force: true });
      await new Promise((r) => setTimeout(r, 25 + Math.random() * 50));
      if (i > 400) throw new Error("db lock timeout");
    }
  }
}

// Serialise read-modify-write in this process; the engine and the web server
// each write different fields and re-read right before writing.
export function updateDb<T>(fn: (db: Db) => T | Promise<T>): Promise<T> {
  if (isReplay()) return Promise.reject(new Error("Read-only demo: run Tikly locally to make changes."));
  const run = chain.then(async () => {
    await fs.mkdir(DATA_DIR, { recursive: true });
    await acquireLock();
    try {
      const db = await readDb();
      const out = await fn(db);
      const tmp = DB_FILE + "." + process.pid + ".tmp";
      await fs.writeFile(tmp, JSON.stringify(db, null, 2));
      await fs.rename(tmp, DB_FILE);
      return out;
    } finally {
      await fs.rm(LOCK_DIR, { recursive: true, force: true });
    }
  });
  chain = run.catch(() => undefined);
  return run;
}

export const newId = (p: string) => p + "_" + Math.random().toString(36).slice(2, 10);

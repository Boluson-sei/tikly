"use client";

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import type { State } from "@/lib/state";
import type { Clip, Payout, User } from "@/lib/types";

export type Me = {
  user: User | null;
  clips?: Clip[];
  payouts?: Payout[];
  totals?: { totalUsd: number; totalCkb: number; todayUsd: number; payouts: number; payoutsToday: number; walletUsd: number; walletCkb: number };
  ckbUsd?: number;
  tiklyWalletNode?: string | null;
};

type Ctx = { state: State | null; me: Me | null; refresh: () => void };
const LiveCtx = createContext<Ctx>({ state: null, me: null, refresh: () => {} });

// Polls the public state and (when signed in) the user's own data, so balances and feeds update live.
export function LiveProvider({ children, intervalMs = 2500 }: { children: ReactNode; intervalMs?: number }) {
  const [state, setState] = useState<State | null>(null);
  const [me, setMe] = useState<Me | null>(null);
  const [n, setN] = useState(0);
  const refresh = useCallback(() => setN((x) => x + 1), []);
  useEffect(() => {
    let alive = true;
    const load = async () => {
      const [s, m] = await Promise.all([
        fetch("/api/state", { cache: "no-store" }).then((r) => (r.ok ? r.json() : null)).catch(() => null),
        fetch("/api/me", { cache: "no-store" }).then((r) => (r.ok ? r.json() : null)).catch(() => null),
      ]);
      if (!alive) return;
      if (s) setState(s);
      if (m) setMe(m);
    };
    load();
    const t = setInterval(load, intervalMs);
    return () => {
      alive = false;
      clearInterval(t);
    };
  }, [intervalMs, n]);
  return <LiveCtx.Provider value={{ state, me, refresh }}>{children}</LiveCtx.Provider>;
}

export const useLive = () => useContext(LiveCtx);

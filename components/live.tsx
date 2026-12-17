"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { State } from "@/lib/state";

const Ctx = createContext<{ state: State | null; error: string | null; refresh: () => void }>({
  state: null,
  error: null,
  refresh: () => {},
});

// Polls /api/state so balances, view counts and the payout feed update live.
export function LiveProvider({ children, intervalMs = 2000 }: { children: ReactNode; intervalMs?: number }) {
  const [state, setState] = useState<State | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [n, setN] = useState(0);
  useEffect(() => {
    let alive = true;
    const load = async () => {
      try {
        const r = await fetch("/api/state", { cache: "no-store" });
        const s = await r.json();
        if (alive) {
          setState(s);
          setError(null);
        }
      } catch (e) {
        if (alive) setError(String(e));
      }
    };
    load();
    const t = setInterval(load, intervalMs);
    return () => {
      alive = false;
      clearInterval(t);
    };
  }, [intervalMs, n]);
  return <Ctx.Provider value={{ state, error, refresh: () => setN((x) => x + 1) }}>{children}</Ctx.Provider>;
}

export const useLive = () => useContext(Ctx);

"use client";

import { useCallback, useEffect, useState } from "react";
import type { Campaign, Clip } from "@/lib/types";
import type { PublicPayout } from "@/lib/state";

export type CampaignView = {
  campaign: Campaign;
  isOwner: boolean;
  spentUsd: number;
  series: { t: number; v: number }[];
  clips: Clip[];
  payouts: PublicPayout[];
};

export function useCampaign(id: string, intervalMs = 3000) {
  const [data, setData] = useState<CampaignView | null>(null);
  const [missing, setMissing] = useState(false);
  const [n, setN] = useState(0);
  const refresh = useCallback(() => setN((x) => x + 1), []);
  useEffect(() => {
    let alive = true;
    const load = async () => {
      const r = await fetch(`/api/campaigns/${id}`, { cache: "no-store" }).catch(() => null);
      if (!alive || !r) return;
      if (r.status === 404) return setMissing(true);
      if (r.ok) setData(await r.json());
    };
    load();
    const t = setInterval(load, intervalMs);
    return () => {
      alive = false;
      clearInterval(t);
    };
  }, [id, intervalMs, n]);
  return { data, missing, refresh };
}

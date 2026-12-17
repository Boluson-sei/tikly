"use client";

import { useEffect, useState } from "react";

// A clipper is identified by a handle + the Fiber node that receives their payouts.
// Stored in the browser for this version (no accounts yet).
export type ClipperId = { handle: string; pubkey: string };

export function useClipperId(defaultPubkey?: string) {
  const [id, setId] = useState<ClipperId>({ handle: "", pubkey: "" });
  useEffect(() => {
    try {
      const s = JSON.parse(localStorage.getItem("tikly.clipper") || "null");
      if (s) setId(s);
    } catch {}
  }, []);
  useEffect(() => {
    if (!id.pubkey && defaultPubkey) setId((x) => ({ ...x, pubkey: defaultPubkey }));
  }, [defaultPubkey, id.pubkey]);
  const save = (v: ClipperId) => {
    setId(v);
    localStorage.setItem("tikly.clipper", JSON.stringify(v));
  };
  return [id, save] as const;
}

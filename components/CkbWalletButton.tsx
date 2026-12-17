"use client";

import { ccc } from "@ckb-ccc/connector-react";
import { useEffect, useMemo, useRef, useState } from "react";

// "Sign in with a CKB wallet" (JoyID, UniSat, MetaMask, OKX, UTXO Global… via CCC).
// The wallet signs a one-time message; the server verifies the signature before creating a session.
function Inner({ onDone }: { onDone: (next: string) => void }) {
  const { open, wallet, disconnect } = ccc.useCcc();
  const signer = ccc.useSigner();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const wanted = useRef(false);

  useEffect(() => {
    if (!signer || !wanted.current) return;
    wanted.current = false;
    (async () => {
      setBusy(true);
      setErr(null);
      try {
        const address = await signer.getRecommendedAddress();
        const ch = await fetch("/api/auth/ckb").then((r) => r.json());
        const signature = await signer.signMessage(ch.message);
        const r = await fetch("/api/auth/ckb", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ token: ch.token, address, signature }),
        });
        const j = await r.json();
        if (!r.ok) throw new Error(j.error || "Sign-in failed");
        onDone(j.next);
      } catch (e) {
        setErr((e as Error).message || "Signing was cancelled");
        disconnect();
      } finally {
        setBusy(false);
      }
    })();
  }, [signer, onDone, disconnect]);

  return (
    <div className="flex flex-col gap-2">
      <button
        className="btn-secondary w-full !py-3"
        disabled={busy}
        onClick={() => {
          wanted.current = true;
          if (signer) {
            disconnect();
          }
          open();
        }}
      >
        <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
          <rect x="2" y="6" width="20" height="13" rx="3" fill="none" stroke="#A78BFA" strokeWidth="2" />
          <path d="M16 12.5h3" stroke="#34F5A4" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M5 6l9-3 2 3" fill="none" stroke="#A78BFA" strokeWidth="2" strokeLinejoin="round" />
        </svg>
        {busy ? "Waiting for signature…" : wallet ? `Continue with ${wallet.name}` : "Continue with a CKB wallet"}
      </button>
      <p className="text-xs text-on-surface-variant text-center">JoyID, UniSat, MetaMask, OKX and more. Signing is free and sends no transaction.</p>
      {err && <p className="text-xs text-error text-center">{err}</p>}
    </div>
  );
}

export default function CkbWalletButton({ onDone }: { onDone: (next: string) => void }) {
  const client = useMemo(() => new ccc.ClientPublicTestnet(), []);
  return (
    <ccc.Provider defaultClient={client} name="Tikly" hideMark>
      <Inner onDone={onDone} />
    </ccc.Provider>
  );
}

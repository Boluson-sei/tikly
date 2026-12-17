"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { useLive } from "@/components/live";
import { Avatar, Page, PageTitle, SignInGate } from "@/components/ui";

export default function Settings() {
  const { me, refresh } = useLive();
  const q = useSearchParams();
  const router = useRouter();
  const welcome = q.get("welcome") === "1";
  const u = me?.user;
  const [handle, setHandle] = useState("");
  const [mode, setMode] = useState<"tikly" | "own">("tikly");
  const [pubkey, setPubkey] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    if (u && !loaded) {
      setHandle(u.handle ?? "");
      setMode(u.payoutMode);
      setPubkey(u.payoutPubkey ?? "");
      setLoaded(true);
    }
  }, [u, loaded]);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    const r = await fetch("/api/me", { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ handle, payoutMode: mode, payoutPubkey: pubkey }) });
    const j = await r.json();
    if (!r.ok) return setMsg({ ok: false, t: j.error });
    setMsg({ ok: true, t: "Saved." });
    refresh();
    if (welcome) router.push("/campaigns");
  }

  return (
    <Page narrow>
      <PageTitle title={welcome ? "Welcome to Tikly 👋" : "Settings"} sub={welcome ? "Pick your clipper handle and where your payouts should go." : "Your profile and payout wallet."} />
      <SignInGate what="manage your settings">
        {u && (
          <form onSubmit={save} className="flex flex-col gap-6">
            <div className="card p-6 flex items-center gap-4">
              <Avatar name={u.handle || u.name} src={u.avatar} size={56} />
              <div className="min-w-0">
                <p className="font-display text-lg font-bold truncate">{u.name}</p>
                <p className="text-sm text-on-surface-variant truncate">
                  {u.kind === "google" ? `Google · ${u.email}` : `CKB wallet · ${u.ckbAddress}`}
                </p>
              </div>
            </div>

            <div className="card p-6 flex flex-col gap-3">
              <label className="label" htmlFor="handle">
                Clipper handle
              </label>
              <div className="flex items-center gap-2">
                <span className="text-on-surface-variant">@</span>
                <input id="handle" className="field" value={handle} onChange={(e) => setHandle(e.target.value)} placeholder="yourname" required />
              </div>
              <p className="text-xs text-on-surface-variant">Shown on campaigns, the leaderboard and payout feeds. Use the same name as your clipping pages.</p>
            </div>

            <div className="card p-6 flex flex-col gap-4">
              <div>
                <h2 className="font-display text-lg font-bold">Payout wallet</h2>
                <p className="text-sm text-on-surface-variant">Every 100 views is paid here in seconds over Fiber Network.</p>
              </div>
              <label className={`flex gap-3 p-4 rounded-md border cursor-pointer ${mode === "tikly" ? "border-primary bg-primary-container/40" : "border-outline-variant"}`}>
                <input type="radio" name="mode" checked={mode === "tikly"} onChange={() => setMode("tikly")} className="mt-1 accent-[#8B5CF6]" />
                <span>
                  <span className="font-semibold">Tikly Wallet</span> <span className="chip !py-0.5 ml-1">recommended</span>
                  <span className="block text-sm text-on-surface-variant mt-1">
                    No setup. Payouts land on Tikly&apos;s Fiber node and are credited to your account instantly.
                  </span>
                </span>
              </label>
              <label className={`flex gap-3 p-4 rounded-md border cursor-pointer ${mode === "own" ? "border-primary bg-primary-container/40" : "border-outline-variant"}`}>
                <input type="radio" name="mode" checked={mode === "own"} onChange={() => setMode("own")} className="mt-1 accent-[#8B5CF6]" />
                <span className="flex-1 min-w-0">
                  <span className="font-semibold">My own Fiber node</span>
                  <span className="block text-sm text-on-surface-variant mt-1">Self-custody: brands pay your node directly. Paste your node ID (from `node_info`).</span>
                  {mode === "own" && (
                    <input className="field font-mono !text-xs mt-3" value={pubkey} onChange={(e) => setPubkey(e.target.value.trim())} placeholder="03…(66 hex characters)" />
                  )}
                </span>
              </label>
              <p className="text-xs text-on-surface-variant">Changing the wallet applies to clips you submit after saving.</p>
            </div>

            {msg && <p className={`text-sm ${msg.ok ? "text-money" : "text-error"}`}>{msg.t}</p>}
            <div>
              <button className="btn-primary !px-6">{welcome ? "Save and find campaigns →" : "Save changes"}</button>
            </div>
          </form>
        )}
      </SignInGate>
    </Page>
  );
}

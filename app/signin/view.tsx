"use client";

import dynamic from "next/dynamic";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback } from "react";
import { LogoMark } from "@/components/Logo";
import { useLive } from "@/components/live";

const CkbWalletButton = dynamic(() => import("@/components/CkbWalletButton"), {
  ssr: false,
  loading: () => <div className="h-[46px] rounded-md bg-surface-container-high animate-pulse" />,
});

const errors: Record<string, string> = {
  google_not_configured: "Google sign-in isn't switched on yet. Use a CKB wallet for now.",
  google_state: "Google sign-in expired. Please try again.",
  google_token: "Google didn't accept the sign-in. Please try again.",
  google_profile: "Couldn't read your Google profile.",
  google_denied: "Google sign-in was cancelled.",
};

export default function SignIn() {
  const q = useSearchParams();
  const router = useRouter();
  const { refresh } = useLive();
  const err = q.get("error");
  const done = useCallback(
    (next: string) => {
      refresh();
      router.push(q.get("next") && next === "/dashboard" ? q.get("next")! : next);
    },
    [refresh, router, q],
  );

  return (
    <div className="max-w-md mx-auto px-5 py-16 flex flex-col gap-6">
      <div className="flex flex-col items-center gap-3 text-center">
        <LogoMark size={48} />
        <h1 className="font-display text-3xl font-bold">Sign in to Tikly</h1>
        <p className="text-sm text-on-surface-variant">Track your clips and earnings, get paid every 100 views, or launch a campaign.</p>
      </div>
      <div className="card p-6 flex flex-col gap-4">
        <a href="/api/auth/google" className="btn-secondary w-full !py-3 !bg-white !text-[#1f1f1f] !border-white hover:!brightness-95">
          <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
            <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
            <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
            <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
            <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 38.2 44 33 44 24c0-1.3-.1-2.4-.4-3.5z" />
          </svg>
          Continue with Google
        </a>
        <div className="flex items-center gap-3 text-xs text-on-surface-variant">
          <span className="h-px flex-1 bg-outline-variant" /> or <span className="h-px flex-1 bg-outline-variant" />
        </div>
        <CkbWalletButton onDone={done} />
        {err && <p className="text-sm text-error text-center">{errors[err] ?? "Sign-in failed. Please try again."}{q.get("detail") ? ` (Google: ${q.get("detail")})` : ""}</p>}
      </div>
      <p className="text-xs text-on-surface-variant text-center">
        New here? Signing in creates your account. You&apos;ll pick a clipper handle and where your payouts go next.
      </p>
    </div>
  );
}

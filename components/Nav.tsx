"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Logo } from "./Logo";
import { useLive } from "./live";
import { Avatar, usd } from "./ui";

const links = [
  { href: "/campaigns", label: "Campaigns" },
  { href: "/leaderboard", label: "Leaderboard" },
  { href: "/how-it-works", label: "How it works" },
  { href: "/brand", label: "For brands" },
];

export function Nav() {
  const { me, refresh } = useLive();
  const path = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const menu = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const close = (e: MouseEvent) => menu.current && !menu.current.contains(e.target as Node) && setOpen(false);
    document.addEventListener("click", close);
    return () => document.removeEventListener("click", close);
  }, []);
  const user = me?.user;

  async function signOut() {
    await fetch("/api/auth/signout", { method: "POST" });
    setOpen(false);
    refresh();
    router.push("/");
  }

  return (
    <header className="sticky top-0 z-40 bg-surface/80 backdrop-blur-md border-b border-outline-variant">
      <div className="max-w-[1320px] mx-auto px-5 md:px-8 h-16 flex items-center justify-between gap-4">
        <Link href="/" aria-label="Tikly home">
          <Logo />
        </Link>
        <nav className="hidden md:flex items-center gap-1" aria-label="Primary">
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className={`px-3 py-2 rounded-md text-sm font-semibold transition-colors ${path.startsWith(l.href) ? "text-on-surface bg-surface-container-high" : "text-on-surface-variant hover:text-on-surface"}`}
            >
              {l.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          {!me ? (
            <span className="w-24" />
          ) : user ? (
            <>
              <Link href="/dashboard" className="hidden sm:inline-flex chip !text-money !border-money-container !bg-money-container/50">
                {usd(me.totals?.totalUsd ?? 0)} earned
              </Link>
              <div className="relative" ref={menu}>
                <button onClick={() => setOpen(!open)} className="flex items-center gap-2 rounded-full p-1 pr-3 hover:bg-surface-container-high" aria-haspopup="menu" aria-expanded={open}>
                  <Avatar name={user.handle || user.name} src={user.avatar} />
                  <span className="text-sm font-semibold hidden sm:inline max-w-[120px] truncate">{user.handle ? `@${user.handle}` : user.name}</span>
                </button>
                {open && (
                  <div role="menu" className="absolute right-0 mt-2 w-56 card !bg-surface-container p-1.5 shadow-2xl flex flex-col">
                    <Link role="menuitem" href="/dashboard" onClick={() => setOpen(false)} className="btn-ghost !justify-start">
                      My earnings
                    </Link>
                    <Link role="menuitem" href="/brand" onClick={() => setOpen(false)} className="btn-ghost !justify-start">
                      My campaigns
                    </Link>
                    <Link role="menuitem" href="/settings" onClick={() => setOpen(false)} className="btn-ghost !justify-start">
                      Settings & payout wallet
                    </Link>
                    <button role="menuitem" onClick={signOut} className="btn-ghost !justify-start !text-error">
                      Sign out
                    </button>
                  </div>
                )}
              </div>
            </>
          ) : (
            <>
              <Link href="/signin" className="btn-ghost">
                Sign in
              </Link>
              <Link href="/signin?next=/campaigns" className="btn-primary">
                Start clipping
              </Link>
            </>
          )}
        </div>
      </div>
      <nav className="md:hidden flex gap-1 px-4 pb-2 overflow-x-auto" aria-label="Primary mobile">
        {links.map((l) => (
          <Link key={l.href} href={l.href} className={`px-3 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap ${path.startsWith(l.href) ? "bg-surface-container-high" : "text-on-surface-variant"}`}>
            {l.label}
          </Link>
        ))}
      </nav>
    </header>
  );
}

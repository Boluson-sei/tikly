import Link from "next/link";
import { Logo } from "./Logo";

const links = [
  { href: "/campaigns", label: "Campaigns" },
  { href: "/clipper", label: "My earnings" },
  { href: "/brand", label: "For brands" },
];

export function Nav() {
  return (
    <header className="sticky top-0 z-30 bg-surface/95 backdrop-blur border-b border-outline-variant">
      <div className="max-w-[1360px] mx-auto px-6 h-16 flex items-center justify-between gap-4">
        <Link href="/" aria-label="Tikly home">
          <Logo />
        </Link>
        <nav className="hidden md:flex items-center gap-6" aria-label="Primary">
          {links.map((l) => (
            <Link key={l.href} href={l.href} className="text-sm font-semibold text-on-surface-variant hover:text-on-surface transition-colors">
              {l.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          <Link href="/brand/new" className="btn-secondary hidden sm:inline-flex">
            Launch a campaign
          </Link>
          <Link href="/campaigns" className="btn-primary">
            Start clipping
          </Link>
        </div>
      </div>
    </header>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Space_Grotesk, Inter, JetBrains_Mono } from "next/font/google";
import { Nav } from "@/components/Nav";
import { LiveProvider } from "@/components/live";
import { StatusBanner } from "@/components/ui";
import { Logo } from "@/components/Logo";
import "./globals.css";

const spaceGrotesk = Space_Grotesk({ variable: "--font-space-grotesk", subsets: ["latin"], weight: ["500", "600", "700"] });
const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });
const jetbrains = JetBrains_Mono({ variable: "--font-jetbrains", subsets: ["latin"], weight: ["500"] });

export const metadata: Metadata = {
  title: "Tikly — Every 100 views, paid.",
  description: "The clipping platform that pays clippers every 100 views, in seconds, in any country. Powered by Fiber Network.",
};

function Footer() {
  return (
    <footer className="border-t border-outline-variant mt-16">
      <div className="max-w-[1320px] mx-auto px-5 md:px-8 py-10 grid gap-8 md:grid-cols-4 text-sm">
        <div className="flex flex-col gap-3 md:col-span-2">
          <Logo />
          <p className="text-on-surface-variant max-w-sm">The clipping platform that pays every 100 views, in seconds, anywhere in the world. Payments run on Fiber Network, the payment-channel network on CKB.</p>
        </div>
        <div className="flex flex-col gap-2">
          <span className="label">Clippers</span>
          <Link href="/campaigns" className="text-on-surface-variant hover:text-on-surface">Browse campaigns</Link>
          <Link href="/dashboard" className="text-on-surface-variant hover:text-on-surface">My earnings</Link>
          <Link href="/leaderboard" className="text-on-surface-variant hover:text-on-surface">Leaderboard</Link>
        </div>
        <div className="flex flex-col gap-2">
          <span className="label">Brands</span>
          <Link href="/brand/new" className="text-on-surface-variant hover:text-on-surface">Launch a campaign</Link>
          <Link href="/how-it-works" className="text-on-surface-variant hover:text-on-surface">How payouts work</Link>
          <a href="https://github.com/Boluson-sei/tikly" className="text-on-surface-variant hover:text-on-surface">Source code</a>
        </div>
      </div>
      <div className="border-t border-outline-variant">
        <div className="max-w-[1320px] mx-auto px-5 md:px-8 py-4 text-xs text-on-surface-variant flex flex-wrap justify-between gap-2">
          <span>© 2026 Tikly · Running on Fiber Network (CKB testnet)</span>
          <span>Brands pay clippers wallet to wallet over Fiber.</span>
        </div>
      </div>
    </footer>
  );
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${spaceGrotesk.variable} ${inter.variable} ${jetbrains.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col text-on-surface font-body">
        <LiveProvider>
          <Suspense fallback={<div className="h-16 border-b border-outline-variant" />}>
            <Nav />
          </Suspense>
          <StatusBanner />
          <main className="flex-1">{children}</main>
          <Footer />
        </LiveProvider>
      </body>
    </html>
  );
}

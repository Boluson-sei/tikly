import type { Metadata } from "next";
import { Space_Grotesk, Inter, JetBrains_Mono } from "next/font/google";
import { Nav } from "@/components/Nav";
import { LiveProvider } from "@/components/live";
import { ModeBanner } from "@/components/ui";
import "./globals.css";

const spaceGrotesk = Space_Grotesk({ variable: "--font-space-grotesk", subsets: ["latin"], weight: ["500", "600", "700"] });
const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });
const jetbrains = JetBrains_Mono({ variable: "--font-jetbrains", subsets: ["latin"], weight: ["500"] });

export const metadata: Metadata = {
  title: "Tikly — Every 100 views, paid.",
  description: "Clipping campaigns that pay clippers every 100 views, in seconds, in any country, over Fiber Network.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${spaceGrotesk.variable} ${inter.variable} ${jetbrains.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col bg-surface text-on-surface font-body">
        <LiveProvider>
          <Nav />
          <ModeBanner />
          <main className="flex-1">{children}</main>
        </LiveProvider>
        <footer className="border-t border-outline-variant bg-surface-container-low">
          <div className="max-w-[1360px] mx-auto px-6 py-6 flex flex-wrap items-center justify-between gap-4 text-xs text-on-surface-variant">
            <span>© 2026 Tikly · Instant view payouts worldwide · Payments run on Fiber Network (CKB testnet)</span>
            <span>Tikly never holds funds: brands pay clippers wallet to wallet.</span>
          </div>
        </footer>
      </body>
    </html>
  );
}

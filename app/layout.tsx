import type { Metadata, Viewport } from "next";
import Splash from "@/components/Splash";
import Scene3D from "@/components/Scene3D";
import Tilt from "@/components/Tilt";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import "./globals.css";

const SITE = process.env.SITE_URL || "https://outlawscanner.xyz";
const DESCRIPTION = "An AI research agent for Robinhood Chain. Check any Stock Token or meme for impersonation, liquidity, whales and contract risk before you trade. Free, no wallet needed.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: { default: "Outlaw - Token Intelligence for Robinhood Chain", template: "%s · Outlaw" },
  description: DESCRIPTION,
  applicationName: "Outlaw",
  keywords: ["Robinhood Chain", "Robinhood Stock Tokens", "tokenized stocks", "token scanner", "rug checker", "honeypot checker", "fake token checker", "TSLA token", "NVDA token", "crypto research agent"],
  alternates: { canonical: "/" },
  openGraph: { type: "website", siteName: "Outlaw", title: "Outlaw - Token Intelligence for Robinhood Chain", description: DESCRIPTION, url: "/" },
  twitter: { card: "summary_large_image", site: "@tryoutlaw", creator: "@tryoutlaw", title: "Outlaw - Token Intelligence for Robinhood Chain", description: DESCRIPTION },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#040806" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link href="https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=JetBrains+Mono:wght@500;700&display=swap" rel="stylesheet" />
      </head>
      <body>
        <Scene3D />
        <Tilt />
        <Splash />
        <SiteHeader />
        <main className="site-main">{children}</main>
        <SiteFooter />
      </body>
    </html>
  );
}

import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Robinhood Stock Tokens",
  description: " live on-chain prices & risk:Every official Robinhood Stock Token on Robinhood Chain (TSLA, NVDA, AAPL, SPY and more) with live on-chain liquidity, volume and a risk check.",
  alternates: { canonical: "/stocks" },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}

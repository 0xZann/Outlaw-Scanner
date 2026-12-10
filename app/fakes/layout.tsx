import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Fake Robinhood Stock Tokens caught",
  description: "A live list of tokens on Robinhood Chain impersonating Robinhood Stock Tokens or copying their tickers, swept from every pool.",
  alternates: { canonical: "/fakes" },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}

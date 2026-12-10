import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "New pairs on Robinhood Chain",
  description: "The newest token pools on Robinhood Chain. Scan fresh launches for fakes, thin liquidity and whales before you trade.",
  alternates: { canonical: "/new" },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}

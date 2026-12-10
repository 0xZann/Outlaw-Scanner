import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Trending tokens on Robinhood Chain",
  description: "The most traded tokens on Robinhood Chain in the last 24 hours, each one ready to scan for risk.",
  alternates: { canonical: "/trending" },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}

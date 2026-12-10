import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Methodology",
  description: "How Outlaw scores tokens on Robinhood Chain: every rule, data source and limitation.",
  alternates: { canonical: "/methodology" },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}

import type { Metadata } from "next";

export async function generateMetadata({ params }: { params: Promise<{ address: string }> }): Promise<Metadata> {
  const { address } = await params;
  const short = `${address.slice(0, 6)}…${address.slice(-4)}`;
  return {
    title: `Scan ${short}`,
    description: "Honeypot, tax, admin powers, liquidity and holder check for this Base token.",
    twitter: { card: "summary_large_image" },
  };
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}

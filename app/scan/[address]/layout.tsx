import type { Metadata } from "next";

export async function generateMetadata({ params }: { params: Promise<{ address: string }> }): Promise<Metadata> {
  const { address } = await params;
  const q = decodeURIComponent(address);
  const label = /^0x[0-9a-fA-F]{40}$/.test(q) ? `${q.slice(0, 6)}…${q.slice(-4)}` : q.toUpperCase().slice(0, 20);
  return {
    title: `${label} research`,
    description: `Outlaw's agent dossier for ${label} on Robinhood Chain: issuer check, liquidity, holders, contract controls and a risk score.`,
  };
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}

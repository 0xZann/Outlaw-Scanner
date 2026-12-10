import { OG_SIZE, siteCard, tokenCard } from "@/lib/og";
import { research } from "@/lib/robinhood.ts";

export const runtime = "nodejs";
export const alt = "Outlaw risk report for a Robinhood Chain token";
export const size = OG_SIZE;
export const contentType = "image/png";

const usd = (n: number | null) => (n === null ? "–" : n >= 1e6 ? `$${(n / 1e6).toFixed(2)}M` : n >= 1e3 ? `$${(n / 1e3).toFixed(1)}K` : `$${n.toFixed(0)}`);

export default async function TwitterImage({ params }: { params: Promise<{ address: string }> }) {
  const { address } = await params;
  const q = decodeURIComponent(address);
  const r = await Promise.race([research(q).catch(() => null), new Promise<null>((res) => setTimeout(() => res(null), 9000))]);
  if (!r) return siteCard();
  const ticker = r.stock?.ticker ?? r.token.symbol;
  return tokenCard({
    title: `$${ticker}`,
    sub: r.stock ? `${r.stock.company} · Robinhood Stock Token` : r.token.name,
    score: r.score,
    grade: r.grade,
    badge: r.kind === "stock" ? "OFFICIAL STOCK TOKEN" : r.official === false ? "FAKE STOCK TOKEN" : r.grade === "Critical" ? "DANGER" : "RISK REPORT",
    bad: r.official === false || r.grade === "Critical" || r.grade === "High",
    stats: [
      ["Liquidity", usd(r.market.liquidity)],
      ["Holders", r.contract.holders?.toLocaleString("en-US") ?? "–"],
      ["24h", r.market.change24h === null ? "–" : `${r.market.change24h >= 0 ? "+" : ""}${r.market.change24h.toFixed(1)}%`],
    ],
    path: `/scan/${r.stock?.ticker ?? r.address.slice(0, 8) + "…"}`,
  });
}

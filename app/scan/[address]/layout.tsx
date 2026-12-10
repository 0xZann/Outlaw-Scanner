import type { Metadata } from "next";
import { findStock, RH } from "@/lib/robinhoodData.ts";

type Props = { params: Promise<{ address: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const q = decodeURIComponent((await params).address);
  const stock = findStock(q);
  if (stock) {
    const title = `${stock.company} (${stock.ticker}) Robinhood Stock Token: risk score & research`;
    const description = `Is ${stock.ticker} on Robinhood Chain real? Outlaw's agent checks the official ${stock.company} Stock Token contract, its pools, liquidity, holders and contract controls, and flags fake copies.`;
    return { title, description, alternates: { canonical: `/scan/${stock.ticker}` }, openGraph: { title, description, url: `/scan/${stock.ticker}` }, twitter: { card: "summary_large_image", site: "@tryoutlaw", title, description } };
  }
  const label = /^0x[0-9a-fA-F]{40}$/.test(q) ? `${q.slice(0, 6)}…${q.slice(-4)}` : q.toUpperCase().slice(0, 20);
  const title = `${label} risk report on Robinhood Chain`;
  const description = `Outlaw's agent dossier for ${label} on Robinhood Chain: issuer check, liquidity, holders, contract controls and a 0-100 risk score.`;
  return { title, description, openGraph: { title, description }, twitter: { card: "summary_large_image", site: "@tryoutlaw", title, description } };
}

/** Server-rendered context for Stock Token pages, so search engines (and readers) get real content. */
export default async function Layout({ children, params }: Props & { children: React.ReactNode }) {
  const stock = findStock(decodeURIComponent((await params).address));
  return (
    <>
      {children}
      {stock && (
        <div className="wrap">
          <section className="seo-about panel">
            <h2>About {stock.ticker} on Robinhood Chain</h2>
            <p>{stock.ticker} is the official Robinhood Stock Token for {stock.company}: an ERC-20 token on Robinhood Chain (chain ID {RH.id}) issued by Robinhood Assets (Jersey) Limited that tracks the underlying share. Stock Tokens are debt securities and are not offered in the US, UK, Canada, Switzerland or the UAE.</p>
            <p>The official contract address is <code>{stock.address}</code>. Anyone can deploy a token with the same name or ticker, so always compare the address. Outlaw flags copies whose deployer does not match Robinhood&apos;s.</p>
          </section>
        </div>
      )}
    </>
  );
}

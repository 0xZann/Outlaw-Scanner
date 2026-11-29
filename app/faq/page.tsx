"use client";

import Link from "next/link";
import { usePageTitle } from "@/components/usePageTitle";

const FAQ: [string, React.ReactNode][] = [
  ["Which chain does Outlaw scan?", "Base mainnet (chain ID 8453). Paste any ERC-20 contract address on Base, or search by name or ticker."],
  ["Do I need to connect a wallet?", "No. Outlaw only reads public data. You never connect a wallet, sign anything or approve anything."],
  ["What is a honeypot?", "A token you can buy but can't sell, usually because the contract blocks sells or takes almost all of them as tax. Outlaw checks this by simulating a real buy and sell."],
  ["How accurate is the score?", <>It combines four independent sources and a live simulation, which catches the most common traps. It can still miss new tricks, so read the findings, not just the number. See the <Link href="/methodology">methodology</Link>.</>],
  ["Why does a token show 'Unknown' for some checks?", "A data source didn't answer or had no data for that token, often because it's brand new. The report's confidence level drops when that happens."],
  ["Why is LP lock 'Clanker locker' or unknown?", "Clanker and Uniswap v4 launches keep liquidity in their own lock contracts rather than LP tokens, so standard LP lock checks can't always measure them."],
  ["Where do Trending and New pairs come from?", "GeckoTerminal's trending and newest pools on Base, refreshed every minute, each with a quick GoPlus safety check."],
  ["Is this financial advice?", "No. Outlaw is an automated research tool. Always do your own research."],
];

export default function Faq() {
  usePageTitle("FAQ");
  return (
    <div className="wrap page prose">
      <div className="page-head"><h1>Frequently asked questions</h1></div>
      <div className="faq-list">
        {FAQ.map(([q, a], i) => <details key={q} className="panel" open={i === 0}><summary>{q}</summary><div className="muted">{a}</div></details>)}
      </div>
    </div>
  );
}

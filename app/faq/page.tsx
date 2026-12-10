"use client";

import Link from "next/link";
import { usePageTitle } from "@/components/usePageTitle";

const FAQ: [string, React.ReactNode][] = [
  ["Which chain does Outlaw cover?", "Robinhood Chain mainnet (chain ID 4663), Robinhood's Ethereum Layer 2 built on Arbitrum. Type a ticker, a token name or paste a contract address."],
  ["What are Stock Tokens?", "ERC-20 tokens issued by Robinhood Assets (Jersey) Limited that track shares and ETFs like TSLA, NVDA or SPY. They are debt securities and are not offered in the US, UK, Canada, Switzerland or the UAE."],
  ["How does Outlaw spot a fake Stock Token?", "Anyone can name a token \"Tesla • Robinhood Token\". The agent checks the contract address against known Stock Tokens and compares the deployer with Robinhood's. A mismatch is flagged as an impersonation and scored Critical."],
  ["Do I need to connect a wallet?", "No. Outlaw only reads public data. You never connect a wallet, sign or approve anything."],
  ["What does the agent actually do?", "It reads the contract over RPC, pulls every pool from DexScreener, maps holders and checks the deployer on Blockscout, scores the risk, then writes a short brief. Every step is shown in the dossier."],
  ["How accurate is the score?", <>It catches the common traps: impersonations, thin liquidity, whale-heavy supply, unverified or upgradeable contracts and the no-sells honeypot pattern. It can miss new tricks, so read the signals, not just the number. See the <Link href="/methodology">methodology</Link>.</>],
  ["Where do Trending and New pairs come from?", "DexScreener pools on Robinhood Chain, ranked by 24h volume or by pool age, refreshed every minute."],
  ["Is this financial advice?", "No. Outlaw is an automated research tool. Always do your own research."],
]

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

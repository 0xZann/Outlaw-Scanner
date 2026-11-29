"use client";

import { usePageTitle } from "@/components/usePageTitle";
import { GRADE_COLOR } from "@/components/ui";
import { RULES } from "@/lib/analyze.ts";

const SOURCES = [
  ["GoPlus Security", "Contract analysis: honeypot flags, taxes, mint, blacklist, pause, proxy, hidden owner, holder and LP lock data.", "https://gopluslabs.io"],
  ["Honeypot.is", "Simulates a real buy and sell on a fork of Base to confirm the token can be sold and to measure the actual tax.", "https://honeypot.is"],
  ["Blockscout (Base)", "Contract verification, creator and creation time, holder and transfer counts.", "https://base.blockscout.com"],
  ["DexScreener", "Price, liquidity, volume, buys and sells, pair age and project links.", "https://dexscreener.com"],
  ["GeckoTerminal", "Trending and newest pools on Base.", "https://www.geckoterminal.com"],
];

const GRADES: [string, string, string][] = [
  ["Low", "0-19", "No major red flags found."],
  ["Medium", "20-44", "Some risks worth understanding first."],
  ["High", "45-69", "Several serious risks."],
  ["Critical", "70-100", "Honeypot, extreme tax or dangerous admin powers."],
];

const CAT_LABEL: Record<string, string> = { trading: "Trading", contract: "Contract", ownership: "Ownership", liquidity: "Liquidity", holders: "Holders", market: "Market", data: "Reputation" };

export default function Methodology() {
  usePageTitle("Methodology");
  return (
    <div className="wrap page prose">
      <div className="page-head">
        <h1>How Outlaw scores a token</h1>
        <p className="muted">Every scan pulls from four independent sources, runs the rules below and adds up risk points into a score from 0 to 100. Where sources disagree, the live simulation wins for taxes and any source flagging a honeypot is enough.</p>
      </div>

      <section className="panel block">
        <h2>Risk grades</h2>
        <div className="grades">
          {GRADES.map(([g, r, d]) => (
            <div key={g} className="grade-row"><span className="gdot" style={{ background: GRADE_COLOR[g as keyof typeof GRADE_COLOR] }} /><b>{g}</b><code>{r}</code><span className="muted">{d}</span></div>
          ))}
        </div>
      </section>

      <section className="panel block">
        <h2>Data sources</h2>
        <ul className="src-list">
          {SOURCES.map(([n, d, u]) => <li key={n}><a href={u} target="_blank" rel="noreferrer">{n} ↗</a><p className="muted">{d}</p></li>)}
        </ul>
      </section>

      <section className="panel block">
        <h2>Scoring rules</h2>
        <div className="table-scroll">
          <table className="rules">
            <thead><tr><th>Area</th><th>Rule</th><th>Points</th></tr></thead>
            <tbody>{RULES.map((r) => <tr key={r.rule}><td>{CAT_LABEL[r.category]}</td><td>{r.rule}</td><td className="mono">{r.points}</td></tr>)}</tbody>
          </table>
        </div>
        <p className="muted small">Admin powers count less when ownership is renounced. Tokens on GoPlus&apos; trust list are capped at 15 unless they are honeypots.</p>
      </section>

      <section className="panel block">
        <h2>Confidence</h2>
        <p className="muted">Each report shows how many sources answered. <b>High</b> means all four did, <b>Medium</b> three, <b>Low</b> two or fewer. A low-confidence scan can miss risks, so treat its score with extra caution.</p>
      </section>

      <section className="panel block">
        <h2>Limitations</h2>
        <ul className="bullets muted">
          <li>Scans read the contract as it is now. An owner can still change taxes or limits later if the contract allows it.</li>
          <li>The simulation uses a small trade. Some tokens only block large sells or specific wallets.</li>
          <li>Uniswap v4 and Clanker launches lock liquidity in their own contracts, which LP lock scans don&apos;t always detect.</li>
          <li>Holder data excludes pools, burns and locks from concentration, but can&apos;t spot one person using many wallets.</li>
          <li>Nothing here is financial advice. A low score is not a guarantee.</li>
        </ul>
      </section>
    </div>
  );
}

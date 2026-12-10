"use client";

import { usePageTitle } from "@/components/usePageTitle";
import { GRADE_COLOR } from "@/components/ui";
import { RULES } from "@/lib/rhScore.ts";

const SOURCES = [
  ["Robinhood Chain RPC", "Reads the contract directly: name, symbol, decimals, total supply and owner().", "https://docs.robinhood.com/chain/"],
  ["Blockscout (Robinhood Chain)", "Source verification, proxy status, deployer, holder count and the top holders.", "https://robinhoodchain.blockscout.com"],
  ["DexScreener", "Every pool on Robinhood Chain: price, liquidity, volume, buys and sells, pool age.", "https://dexscreener.com/robinhood"],
  ["Gemini (optional)", "When a key is set, writes the brief from the dossier. Without it, a rule-based brief is used. It never changes the score.", "https://ai.google.dev"],
]

const GRADES: [string, string, string][] = [
  ["Low", "0-19", "No major red flags found."],
  ["Medium", "20-44", "Some risks worth understanding first."],
  ["High", "45-69", "Several serious risks."],
  ["Critical", "70-100", "Impersonation, honeypot pattern or several serious risks together."],
];


export default function Methodology() {
  usePageTitle("Methodology");
  return (
    <div className="wrap page prose">
      <div className="page-head">
        <h1>How Outlaw scores a token</h1>
        <p className="muted">The agent reads the contract over RPC, every DexScreener pool, Blockscout holders and the deployer, runs the rules below and adds up risk points into a score from 0 to 100.</p>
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
            <tbody>{RULES.map(([cat, rule, pts]) => <tr key={rule}><td>{cat}</td><td>{rule}</td><td className="mono">+{pts}</td></tr>)}</tbody>
          </table>
        </div>
        <p className="muted small">Official Stock Tokens are recognised by address or by sharing the deployer of Robinhood&apos;s known Stock Tokens. They are upgradeable by design, so that is not counted against them.</p>
      </section>

      <section className="panel block">
        <h2>Limitations</h2>
        <ul className="bullets muted">
          <li>Robinhood Chain has no public honeypot simulator yet, so the agent flags the honeypot pattern (many buys, zero sells) rather than simulating a sell.</li>
          <li>Scans read the contract as it is now. An owner can still change it later if the contract allows it.</li>
          <li>Stock Token pools can drift from the share price when markets are closed; the brief points this out.</li>
          <li>Holder data excludes pools from concentration, but can&apos;t spot one person using many wallets.</li>
          <li>Nothing here is financial advice. A low score is not a guarantee.</li>
        </ul>
      </section>
    </div>
  );
}

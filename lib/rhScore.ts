import type { Grade, Research, Signal } from "./robinhoodData.ts";

/** Pure scoring and brief logic for the Robinhood research agent (no network; unit-tested). */
export const gradeOf = (score: number): Grade => (score >= 70 ? "Critical" : score >= 45 ? "High" : score >= 20 ? "Medium" : "Low");

const usd = (n: number) => (n >= 1e6 ? `$${(n / 1e6).toFixed(2)}M` : n >= 1e3 ? `$${(n / 1e3).toFixed(1)}K` : `$${n.toFixed(0)}`);

/** Points per rule, documented on the methodology page. */
export const RULES: [string, string, number][] = [
  ["Identity", "Name claims Robinhood Stock Token but the deployer is not Robinhood", 70],
  ["Trading", "Buys but zero sells in 24h (honeypot pattern)", 35],
  ["Liquidity", "No pool found", 30],
  ["Liquidity", "Under $10K in pools", 25],
  ["Liquidity", "$10K to $50K in pools", 10],
  ["Holders", "Top 10 wallets hold over 50% (pools excluded)", 20],
  ["Holders", "Top 10 wallets hold 30-50%", 10],
  ["Holders", "Fewer than 100 holders", 10],
  ["Contract", "Source code not verified", 15],
  ["Contract", "Upgradeable proxy", 10],
  ["Ownership", "Owner wallet not renounced", 10],
  ["Market", "First pool under 24 hours old", 15],
  ["Market", "First pool under 7 days old", 5],
  ["Market", "Price down over 60% in 24h", 10],
  ["Stock Token", "Under $50K on-chain liquidity", 12],
  ["Stock Token", "Pools disagree on price by over 1.5%", 8],
];

export function assess(kind: Research["kind"], official: boolean | null, claimsStock: boolean, m: Research["market"], c: Research["contract"]) {
  const s: Signal[] = [];
  let score = 0;
  const add = (level: Signal["level"], pts: number, title: string, detail: string) => { s.push({ level, title, detail }); score += pts; };

  if (claimsStock && official === false) add("bad", 70, "Fake Stock Token", "The name claims to be a Robinhood Stock Token, but it was not deployed by Robinhood's Stock Token deployer. Treat it as an impersonation.");
  if (kind === "stock") {
    add("good", 0, "Official Robinhood Stock Token", "Issued by Robinhood Assets (Jersey) Limited as a tokenised debt security tracking the underlying share.");
    add("info", 0, "Not available everywhere", "Stock Tokens are not offered in the US, UK, Canada, Switzerland or the UAE, and minting follows Robinhood's tokenization windows.");
    if ((m.liquidity ?? 0) < 50_000) add("warn", 12, "Thin on-chain liquidity", `Only ${usd(m.liquidity ?? 0)} sits in DEX pools, so large swaps will move the price well away from the share price.`);
    if (m.spreadPct !== null && m.spreadPct > 1.5) add("warn", 8, "Pools disagree on price", `Prices differ by ${m.spreadPct.toFixed(1)}% across pools. Off-hours pools often drift from the market close.`);
  } else {
    if (m.liquidity === null) add("bad", 30, "No liquidity found", "No DEX pool on Robinhood Chain trades this token, so there may be no way to sell it.");
    else if (m.liquidity < 10_000) add("bad", 25, "Very low liquidity", `${usd(m.liquidity)} in pools. A few sells can crash the price.`);
    else if (m.liquidity < 50_000) add("warn", 10, "Low liquidity", `${usd(m.liquidity)} in pools.`);
    else add("good", 0, "Healthy liquidity", `${usd(m.liquidity)} across ${m.pools.length} pool${m.pools.length === 1 ? "" : "s"}.`);
    if (m.ageHours !== null && m.ageHours < 24) add("warn", 15, "Brand new", `First pool opened ${m.ageHours < 1 ? "under an hour" : `${Math.round(m.ageHours)} hours`} ago. Most rugs happen in the first day.`);
    else if (m.ageHours !== null && m.ageHours < 24 * 7) add("warn", 5, "Under a week old", "Little trading history to judge.");
    if ((m.buys24h ?? 0) > 20 && (m.sells24h ?? 0) === 0) add("bad", 35, "Nobody is selling", `${m.buys24h} buys and zero sells in 24h. That is the classic honeypot pattern.`);
    if (m.change24h !== null && m.change24h < -60) add("warn", 10, "Price collapsed", `Down ${Math.abs(m.change24h).toFixed(0)}% in 24h.`);
    if (c.verified === false) add("bad", 15, "Source code not verified", "Nobody can read what the contract does.");
    else if (c.verified) add("good", 0, "Verified source code", "The contract source is published on the explorer.");
    if (c.proxy) add("warn", 10, "Upgradeable contract", "The owner can swap the code behind this token at any time.");
    if (c.owner && c.renounced === false) add("warn", 10, "Owner still in control", `Owner ${c.owner.slice(0, 6)}…${c.owner.slice(-4)} may hold admin powers.`);
    else if (c.renounced) add("good", 0, "Ownership renounced", "No admin wallet controls the contract.");
    if (c.top10Pct !== null && c.top10Pct > 50) add("bad", 20, "Whales hold most of it", `Top 10 wallets hold ${c.top10Pct.toFixed(1)}% outside the pools.`);
    else if (c.top10Pct !== null && c.top10Pct > 30) add("warn", 10, "Concentrated supply", `Top 10 wallets hold ${c.top10Pct.toFixed(1)}%.`);
    if (c.holders !== null && c.holders < 100) add("warn", 10, "Few holders", `${c.holders} wallets hold this token.`);
  }
  return { signals: s, score: Math.min(100, score) };
}

/** Free, deterministic research brief used when no Gemini key is set or the model fails. */
export function ruleBrief(r: Omit<Research, "brief" | "briefSource">): Research["brief"] {
  const m = r.market;
  const bad = r.signals.filter((s) => s.level === "bad");
  const warn = r.signals.filter((s) => s.level === "warn");
  const what = r.kind === "stock"
    ? `${r.token.symbol} is the official Robinhood Stock Token for ${r.stock?.company ?? r.token.name}, an ERC-20 on Robinhood Chain that tracks the underlying share.`
    : r.official === false
      ? `${r.token.name} ($${r.token.symbol}) borrows Robinhood's Stock Token naming but was not issued by Robinhood.`
      : `${r.token.name} ($${r.token.symbol}) is a community token trading on Robinhood Chain.`;
  const market = m.liquidity === null
    ? "There is no on-chain liquidity to trade against."
    : `It trades across ${m.pools.length} pool${m.pools.length === 1 ? "" : "s"} with ${usd(m.liquidity)} liquidity and ${usd(m.volume24h ?? 0)} of volume in the last day${m.change24h !== null ? `, ${m.change24h >= 0 ? "up" : "down"} ${Math.abs(m.change24h).toFixed(1)}%` : ""}.`;
  const risks = bad.length || warn.length
    ? [...bad, ...warn].slice(0, 3).map((x) => x.title.toLowerCase()).join(", ").replace(/^./, (c) => c.toUpperCase()) + "."
    : "No red flags in the data Outlaw could read.";
  const bottom = r.grade === "Critical" ? "Critical risk. The data points to a trap or an impersonation." : r.grade === "High" ? "High risk. Size any position as money you can lose." : r.grade === "Medium" ? "Medium risk. Check the flagged items yourself before trading." : "Low risk on the checks Outlaw ran.";
  return [
    { label: "Overview", text: what },
    { label: "Market", text: market },
    { label: "Risks", text: risks },
    { label: "Bottom line", text: `${bottom} Automated research, not financial advice.` },
  ];
}

export const RESEARCH_SYSTEM = `You are Outlaw's research agent for Robinhood Chain. You get a JSON dossier on one token (either an official Robinhood Stock Token or a community token) and write a short research brief.

Write exactly four lines, each starting with its label:
Overview: what the token is, in one or two sentences.
Market: liquidity, volume, price action and pool spread, using only numbers in the dossier.
Risks: the two or three findings that matter most, plain words.
Bottom line: one sentence matching the grade, ending with "Not financial advice."

Rules: plain text, no markdown. Never invent numbers or facts. Never tell the user to buy or sell or predict price. If a Stock Token, mention it tracks the share but on-chain pools can drift off-hours. If the name imitates Robinhood but official is false, say so first.`;

export function parseBrief(text: string): Research["brief"] | null {
  const out: Research["brief"] = [];
  for (const line of text.split(/\n+/)) {
    const m = line.replace(/\*+/g, "").match(/^\s*(Overview|Market|Risks|Bottom line)\s*:\s*(.+)$/i);
    if (m) out.push({ label: m[1].replace(/^./, (c) => c.toUpperCase()), text: m[2].trim() });
  }
  return out.length >= 3 ? out : null;
}

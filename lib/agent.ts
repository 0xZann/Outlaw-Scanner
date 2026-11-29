import type { Report } from "./types.ts";

export const VERDICT_SYSTEM = `You are Outlaw, a streetwise token analyst who knows every trick shady deployers use. You read a scan report of an ERC-20 token on Base and give the user a straight verdict.

Rules:
- 3 to 5 short sentences, plain text, no markdown, no lists.
- Open with a one-line call that matches the grade (Low, Medium, High, Critical). If it's a honeypot, say clearly that selling appears to be blocked.
- Then explain the two or three findings that matter most for someone holding the token, in plain words.
- Use only facts in the report. If a check is missing or confidence is not High, say what couldn't be verified. Never invent numbers.
- Never tell the user to buy or sell and never predict price. End with a short reminder that this is an automated scan, not financial advice.
- Reply in the language given in "language".`;

export function reportForModel(r: Report) {
  return {
    token: `${r.token.name} ($${r.token.symbol}) on ${r.chain}`,
    grade: r.grade,
    score: r.score,
    confidence: r.confidence,
    honeypot: r.security.honeypot,
    honeypotReason: r.security.honeypotReason,
    buyTaxPct: r.security.buyTax,
    sellTaxPct: r.security.sellTax,
    ownerRenounced: r.owner.renounced,
    liquidityUsd: r.liquidity.usd,
    lpLockedPct: r.liquidity.lockedPercent,
    holders: r.stats.holders,
    top10Pct: r.stats.top10Percent,
    creatorPct: r.creator.percent,
    ageHours: r.stats.ageHours,
    findings: r.findings.filter((f) => f.level !== "good").map((f) => `${f.level.toUpperCase()}: ${f.title}. ${f.detail}`),
    cleanChecks: r.findings.filter((f) => f.level === "good").map((f) => f.title),
    sourcesMissing: r.sources.filter((s) => !s.ok).map((s) => s.name),
  };
}

export function verdictPrompt(r: Report, language = "English") {
  return `language: ${language}\n\nScan report:\n${JSON.stringify(reportForModel(r))}`;
}

import { test } from "node:test";
import assert from "node:assert/strict";
import { analyze, gradeFor, quickGrade } from "../lib/analyze.ts";
import { DANGER_RAW, SAMPLE_RAW, sampleReport, sampleTrending } from "../lib/sample.ts";

test("clean sample: core facts", () => {
  const r = sampleReport();
  assert.equal(r.token.symbol, "NAPS");
  assert.equal(r.security.honeypot, false);
  assert.equal(r.security.simulated, true);
  assert.equal(r.security.sellTax, 1); // simulation wins over GoPlus
  assert.equal(r.owner.renounced, true);
  assert.equal(r.liquidity.usd, 184500);
  assert.equal(r.liquidity.lockedPercent, 100);
  assert.equal(r.stats.holders, 4120);
  // top 10 excludes the pool contract and the burn address
  assert.ok(Math.abs(r.stats.top10Percent! - 18.4) < 0.01, String(r.stats.top10Percent));
  assert.equal(r.holders.find((h) => h.address.endsWith("dead"))?.tag, "burn");
  assert.equal(r.holders.find((h) => h.tag === "creator")?.percent.toFixed(1), "3.1");
  assert.equal(r.confidence, "High");
});

test("clean sample: score", () => {
  const r = sampleReport();
  assert.equal(r.score, 5); // creator 3.1%
  assert.equal(r.grade, "Low");
  assert.ok(r.findings.some((f) => f.id === "honeypot" && f.level === "good"));
});

test("dangerous token scores Critical", () => {
  const r = analyze(DANGER_RAW);
  assert.ok(r.score >= 70, `score ${r.score}`);
  assert.equal(r.grade, "Critical");
  const ids = r.findings.map((f) => f.id);
  for (const id of ["source", "mint", "taxmod", "pause", "selltax", "lplock", "liq", "age"]) assert.ok(ids.includes(id), id);
  assert.equal(r.security.sellTax, 35);
  assert.equal(r.liquidity.lockedPercent, 0);
});

test("honeypot forces 100", () => {
  const r = analyze({ ...SAMPLE_RAW, honeypot: { simulationSuccess: true, honeypotResult: { isHoneypot: true, honeypotReason: "TRANSFER_FROM_FAILED" }, simulationResult: { buyTax: 0, sellTax: 100 } } });
  assert.equal(r.score, 100);
  assert.equal(r.findings[0].id, "honeypot");
  assert.equal(r.findings[0].level, "critical");
});

test("missing sources degrade confidence, never crash", () => {
  const r = analyze({ address: "0xabc", chain: "Base", chainId: 8453, explorer: "x", pairs: null });
  assert.equal(r.confidence, "Low");
  assert.equal(r.security.honeypot, null);
  assert.ok(r.findings.some((f) => f.id === "coverage"));
});

test("quick grade and helpers", () => {
  assert.equal(quickGrade({ sell_tax: "1" })?.grade, "Honeypot");
  assert.equal(quickGrade({ is_open_source: "1", sell_tax: "0" })?.grade, "Low");
  assert.equal(quickGrade(null), null);
  assert.equal(gradeFor(45), "High");
  assert.equal(sampleTrending("trending").length, 8);
  assert.equal(sampleTrending("trending")[5].quick?.grade, "Honeypot");
});

test("rule verdict: English and Indonesian", async () => {
  const { ruleVerdict } = await import("../lib/verdictRules.ts");
  const en = ruleVerdict(sampleReport(), "English");
  assert.match(en, /^Low risk\./);
  assert.match(en, /simulated buy and sell/);
  assert.match(en, /not financial advice/);
  const idv = ruleVerdict(analyze(DANGER_RAW), "Indonesian (casual)");
  assert.match(idv, /^Risiko kritis\./);
  assert.match(idv, /Yang perlu diwaspadai/);
  const hp = ruleVerdict(analyze({ ...SAMPLE_RAW, honeypot: { simulationSuccess: true, honeypotResult: { isHoneypot: true }, simulationResult: { buyTax: 0, sellTax: 100 } } }), "English");
  assert.match(hp, /^Honeypot detected/);
});

test("on-chain image normalising", async () => {
  const { normaliseImage } = await import("../lib/images.ts");
  assert.equal(normaliseImage("ipfs://bafkreiabc"), "https://ipfs.io/ipfs/bafkreiabc");
  assert.equal(normaliseImage("ipfs://ipfs/QmX"), "https://ipfs.io/ipfs/QmX");
  assert.equal(normaliseImage("https://img.example/a.png"), "https://img.example/a.png");
  assert.equal(normaliseImage("http://img.example/a.png"), "https://img.example/a.png");
  assert.equal(normaliseImage("QmYwAPJzv5CZsnA625s3Xf2nemtYgPpHdWEz79ojWnPbdG"), "https://ipfs.io/ipfs/QmYwAPJzv5CZsnA625s3Xf2nemtYgPpHdWEz79ojWnPbdG");
  assert.equal(normaliseImage(""), undefined);
  assert.equal(normaliseImage("javascript:alert(1)"), undefined);
  assert.equal(normaliseImage(42), undefined);
});

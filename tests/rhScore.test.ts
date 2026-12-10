import { test } from "node:test";
import assert from "node:assert/strict";
import { assess, gradeOf, parseBrief, ruleBrief } from "../lib/rhScore.ts";
import type { Research } from "../lib/robinhoodData.ts";

const market = (o: Partial<Research["market"]> = {}): Research["market"] => ({ priceUsd: 1, change1h: 0, change24h: 0, volume24h: 100_000, liquidity: 500_000, fdv: null, buys24h: 300, sells24h: 280, ageHours: 400, spreadPct: 0.2, pools: [{ dex: "uniswap", pair: "0x1", quote: "WETH", liquidity: 500_000, priceUsd: 1, volume24h: 100_000 }], ...o });
const contract = (o: Partial<Research["contract"]> = {}): Research["contract"] => ({ verified: true, proxy: false, creator: "0xc", owner: "0x0000000000000000000000000000000000000000", renounced: true, holders: 3000, top10Pct: 12, ...o });

test("grades by score band", () => {
  assert.equal(gradeOf(0), "Low"); assert.equal(gradeOf(20), "Medium"); assert.equal(gradeOf(45), "High"); assert.equal(gradeOf(70), "Critical");
});

test("clean community token scores low", () => {
  const { score } = assess("token", null, false, market(), contract());
  assert.equal(score, 0);
});

test("fake Stock Token is critical", () => {
  const { score, signals } = assess("token", false, true, market(), contract());
  assert.ok(score >= 70);
  assert.equal(signals[0].title, "Fake Stock Token");
});

test("no sells with many buys flags the honeypot pattern", () => {
  const { signals, score } = assess("token", null, false, market({ buys24h: 80, sells24h: 0 }), contract());
  assert.ok(signals.some((s) => s.title === "Nobody is selling"));
  assert.ok(score >= 35);
});

test("thin, new, whale-heavy, unverified token is critical", () => {
  const { score } = assess("token", null, false, market({ liquidity: 4000, ageHours: 3 }), contract({ verified: false, top10Pct: 70, holders: 40, renounced: false, owner: "0xabc" }));
  assert.equal(gradeOf(score), "Critical");
});

test("official stock token ignores proxy and stays low", () => {
  const { score } = assess("stock", true, true, market(), contract({ proxy: true }));
  assert.equal(score, 0);
});

test("stock token with thin pools and spread gets caution", () => {
  const { score } = assess("stock", true, true, market({ liquidity: 20_000, spreadPct: 3 }), contract());
  assert.equal(score, 20);
});

test("parses a model brief and rejects junk", () => {
  const b = parseBrief("**Overview:** A.\nMarket: B.\nRisks: C.\nBottom line: D. Not financial advice.");
  assert.equal(b?.length, 4);
  assert.equal(b?.[3].label, "Bottom line");
  assert.equal(parseBrief("hello"), null);
});

test("rule brief has four sections", () => {
  const m = market(), c = contract();
  const { signals, score } = assess("token", null, false, m, c);
  const brief = ruleBrief({ query: "x", address: "0x1", kind: "token", official: null, token: { name: "X", symbol: "X", decimals: 18, totalSupply: 1 }, market: m, contract: c, signals, score, grade: gradeOf(score), steps: [], links: { explorer: "", dexscreener: "" }, generatedAt: "" });
  assert.deepEqual(brief.map((x) => x.label), ["Overview", "Market", "Risks", "Bottom line"]);
});

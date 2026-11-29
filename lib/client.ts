"use client";

import { VERDICT_SYSTEM, verdictPrompt } from "./agent.ts";
import { sampleReport, sampleTrending } from "./sample.ts";
import { ruleVerdict } from "./verdictRules.ts";
import type { Report, TrendingToken } from "./types.ts";

export type Hit = { address: string; name: string; symbol: string; liquidity: number | null; imageUrl?: string };

/** True only in the hosted preview build: no server, so data is sample data and the verdict uses the viewer's built-in AI, falling back to the rule-based verdict. */
export const IS_PREVIEW = process.env.NEXT_PUBLIC_PREVIEW === "1";
export const isAddress = (s: string) => /^0x[0-9a-fA-F]{40}$/.test(s.trim());

async function json<T>(res: Response): Promise<T> {
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((data as { error?: string }).error || `Request failed (${res.status})`);
  return data as T;
}
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function scan(address: string): Promise<Report> {
  if (IS_PREVIEW) { await wait(2600); return sampleReport(); }
  return json<Report>(await fetch(`/api/scan?address=${encodeURIComponent(address.trim())}`));
}

export async function search(q: string): Promise<Hit[]> {
  if (IS_PREVIEW) return [];
  return (await json<{ items: Hit[] }>(await fetch(`/api/search?q=${encodeURIComponent(q)}`))).items;
}

export const MAX_PAGES = 5;
export async function pools(kind: "trending" | "new", page = 1): Promise<TrendingToken[]> {
  if (IS_PREVIEW) { await wait(500); return page === 1 ? sampleTrending(kind) : []; }
  return (await json<{ items: TrendingToken[] }>(await fetch(`/api/trending?kind=${kind}&page=${page}`, { cache: "no-store" }))).items;
}

/** The site is English-only, so verdicts are always written in English. */
export function userLanguage(): string {
  return "English";
}

type SampleFn = ((input: unknown, opts?: unknown) => Promise<{ text: string }>) | null;
export type Verdict = { text: string; source: "ai" | "rules" };

export async function verdict(report: Report): Promise<Verdict> {
  const language = userLanguage();
  if (IS_PREVIEW) {
    try {
      const host = (globalThis as unknown as { claude?: { use: (n: string) => Promise<SampleFn> } }).claude;
      const sample = host ? await host.use("sample") : null;
      if (sample) {
        const res = await sample([{ role: "user", content: `${VERDICT_SYSTEM}\n\n${verdictPrompt(report, language)}` }], { cache: false });
        if (res.text.trim()) return { text: res.text.trim(), source: "ai" };
      }
    } catch { /* fall back */ }
    return { text: ruleVerdict(report, language), source: "rules" };
  }
  try {
    const data = await json<{ verdict: string; source: "ai" | "rules" }>(
      await fetch("/api/verdict", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ report, language }) }),
    );
    return { text: data.verdict, source: data.source ?? "ai" };
  } catch {
    return { text: ruleVerdict(report, language), source: "rules" };
  }
}

export type Recent = { address: string; symbol: string; name: string; score: number; grade: Report["grade"]; at: number };
const RECENT_KEY = "outlaw:recent";
export function loadRecent(): Recent[] {
  try { return JSON.parse(localStorage.getItem(RECENT_KEY) || "[]"); } catch { return []; }
}
export function saveRecent(r: Report) {
  try {
    const next = [{ address: r.address, symbol: r.token.symbol, name: r.token.name, score: r.score, grade: r.grade, at: Date.now() }, ...loadRecent().filter((p) => p.address !== r.address)].slice(0, 10);
    localStorage.setItem(RECENT_KEY, JSON.stringify(next));
    window.dispatchEvent(new Event("outlaw:recent"));
  } catch { /* storage unavailable */ }
}

export type DeployedToken = { address: string; name: string; symbol: string; grade: string | null; createdAt: string | null };
export async function deployer(address: string): Promise<DeployedToken[]> {
  if (IS_PREVIEW) return [];
  return (await json<{ items: DeployedToken[] }>(await fetch(`/api/deployer?address=${encodeURIComponent(address)}`))).items;
}

export type Watch = { address: string; symbol: string; name: string; imageUrl?: string; score: number; grade: Report["grade"]; at: number };
const WATCH_KEY = "outlaw:watch";
export function loadWatch(): Watch[] {
  try { return JSON.parse(localStorage.getItem(WATCH_KEY) || "[]"); } catch { return []; }
}
export function isWatched(address: string) { return loadWatch().some((w) => w.address === address.toLowerCase()); }
export function toggleWatch(r: Report): boolean {
  const list = loadWatch();
  const on = list.some((w) => w.address === r.address);
  const next = on ? list.filter((w) => w.address !== r.address) : [{ address: r.address, symbol: r.token.symbol, name: r.token.name, imageUrl: r.token.imageUrl, score: r.score, grade: r.grade, at: Date.now() }, ...list].slice(0, 50);
  try { localStorage.setItem(WATCH_KEY, JSON.stringify(next)); window.dispatchEvent(new Event("outlaw:watch")); } catch { /* ignore */ }
  return !on;
}
export function removeWatch(address: string) {
  try { localStorage.setItem(WATCH_KEY, JSON.stringify(loadWatch().filter((w) => w.address !== address))); window.dispatchEvent(new Event("outlaw:watch")); } catch { /* ignore */ }
}

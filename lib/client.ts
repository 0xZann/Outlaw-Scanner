"use client";

import type { Grade, Research, RhRow } from "./robinhoodData.ts";
import { rhSampleResearch, rhSampleRows } from "./robinhoodSample.ts";

export type Hit = { address: string; name: string; symbol: string; liquidity: number | null; imageUrl?: string; stock?: string };
export type ListKind = "stocks" | "tokens" | "new";

/** True only in the hosted preview build (no server): data is sample data. */
export const IS_PREVIEW = process.env.NEXT_PUBLIC_PREVIEW === "1";
export const isAddress = (s: string) => /^0x[0-9a-fA-F]{40}$/.test(s.trim());

async function json<T>(res: Response): Promise<T> {
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((data as { error?: string }).error || `Request failed (${res.status})`);
  return data as T;
}
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function rhList(kind: ListKind): Promise<RhRow[]> {
  if (IS_PREVIEW) {
    await wait(500);
    const rows = rhSampleRows(kind === "stocks" ? "stocks" : "tokens");
    return kind === "new" ? rows.sort((a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0)) : rows;
  }
  return (await json<{ items: RhRow[] }>(await fetch(`/api/robinhood/list?kind=${kind}`, { cache: "no-store" }))).items;
}

export async function rhResearch(q: string): Promise<Research> {
  if (IS_PREVIEW) { await wait(2400); return rhSampleResearch(q); }
  return json<Research>(await fetch(`/api/robinhood/research?q=${encodeURIComponent(q.trim())}`, { cache: "no-store" }));
}

export async function search(q: string): Promise<Hit[]> {
  if (IS_PREVIEW) return [];
  return (await json<{ items: Hit[] }>(await fetch(`/api/robinhood/search?q=${encodeURIComponent(q)}`))).items;
}

/** Where a token's dossier lives: stocks by ticker, everything else by address. */
export const scanHref = (r: { address: string; stock?: { ticker: string } | string }) =>
  `/scan/${typeof r.stock === "string" ? r.stock : r.stock ? r.stock.ticker : r.address.toLowerCase()}`;

export type Saved = { address: string; key: string; symbol: string; name: string; imageUrl?: string; score: number; grade: Grade; at: number };
const toSaved = (r: Research): Saved => ({ address: r.address, key: r.stock?.ticker ?? r.address, symbol: r.stock?.ticker ?? r.token.symbol, name: r.stock?.company ?? r.token.name, imageUrl: r.token.imageUrl, score: r.score, grade: r.grade, at: Date.now() });

function load(key: string): Saved[] {
  try { return JSON.parse(localStorage.getItem(key) || "[]"); } catch { return []; }
}
function store(key: string, list: Saved[], event: string) {
  try { localStorage.setItem(key, JSON.stringify(list)); window.dispatchEvent(new Event(event)); } catch { /* storage unavailable */ }
}

const RECENT = "outlaw:rh-recent";
const WATCH = "outlaw:rh-watch";
export const loadRecent = () => load(RECENT);
export const saveRecent = (r: Research) => store(RECENT, [toSaved(r), ...load(RECENT).filter((p) => p.address !== r.address)].slice(0, 10), "outlaw:recent");
export const loadWatch = () => load(WATCH);
export const isWatched = (address: string) => load(WATCH).some((w) => w.address === address.toLowerCase());
export function toggleWatch(r: Research): boolean {
  const on = isWatched(r.address);
  store(WATCH, on ? load(WATCH).filter((w) => w.address !== r.address) : [toSaved(r), ...load(WATCH)].slice(0, 50), "outlaw:watch");
  return !on;
}
export const removeWatch = (address: string) => store(WATCH, load(WATCH).filter((w) => w.address !== address), "outlaw:watch");

export type FakeRow = RhRow & { reason: "name" | "ticker"; imitates: string; creator: string | null; firstSeen: number | null };
export async function rhFakes(): Promise<{ items: FakeRow[]; counts: { recent: number; total: number } | null }> {
  if (IS_PREVIEW) return { items: [], counts: null };
  return json(await fetch("/api/robinhood/fakes", { cache: "no-store" }));
}

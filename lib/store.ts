import "server-only";

/**
 * Tiny Upstash Redis client over REST (no dependency). Works with the Vercel Marketplace
 * Upstash integration, which sets KV_REST_API_URL / KV_REST_API_TOKEN (or UPSTASH_REDIS_REST_*).
 * Every function is a no-op when no database is configured, so the site still runs without one.
 */
const URL_ = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL || "";
const TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN || "";
export const storeEnabled = Boolean(URL_ && TOKEN);

type Cmd = (string | number)[];
async function pipeline(cmds: Cmd[]): Promise<unknown[] | null> {
  if (!storeEnabled) return null;
  try {
    const res = await fetch(`${URL_.replace(/\/$/, "")}/pipeline`, {
      method: "POST",
      headers: { Authorization: `Bearer ${TOKEN}`, "Content-Type": "application/json" },
      body: JSON.stringify(cmds),
      cache: "no-store",
      signal: AbortSignal.timeout(4000),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { result?: unknown; error?: string }[];
    return data.map((d) => (d.error ? null : d.result));
  } catch {
    return null;
  }
}

/** One stored observation of a token. */
export type Point = { t: number; s: number; l: number | null; h: number | null; p: number | null };
const KEEP = 240; // about eight months of daily points, or less if scanned more often

/** Store a point for this token, at most one per 30 minutes. */
export async function recordPoint(address: string, p: Point): Promise<void> {
  const a = address.toLowerCase();
  const lock = await pipeline([["SET", `hist:lock:${a}`, "1", "NX", "EX", 1800]]);
  if (!lock || lock[0] !== "OK") return;
  await pipeline([["LPUSH", `hist:${a}`, JSON.stringify(p)], ["LTRIM", `hist:${a}`, 0, KEEP - 1]]);
}

/** Oldest first. */
export async function getHistory(address: string): Promise<Point[]> {
  const r = await pipeline([["LRANGE", `hist:${address.toLowerCase()}`, 0, KEEP - 1]]);
  const list = (r?.[0] as string[] | null) ?? [];
  return list.map((x) => { try { return JSON.parse(x) as Point; } catch { return null; } }).filter((x): x is Point => !!x).reverse();
}

/** Remember an impostor the first time it is seen (score = first-seen time). */
export async function recordFake(address: string): Promise<void> {
  await pipeline([["ZADD", "fakes:seen", "NX", Date.now(), address.toLowerCase()]]);
}

/** How many impostors were first caught in the last `days` days, and in total. */
export async function fakeCounts(days = 7): Promise<{ recent: number; total: number } | null> {
  const r = await pipeline([["ZCOUNT", "fakes:seen", Date.now() - days * 86_400_000, "+inf"], ["ZCARD", "fakes:seen"]]);
  if (!r) return null;
  return { recent: Number(r[0] ?? 0), total: Number(r[1] ?? 0) };
}

/** First-seen time for each address, for the fakes list. */
export async function fakeFirstSeen(addresses: string[]): Promise<Record<string, number>> {
  if (!addresses.length) return {};
  const r = await pipeline(addresses.map((a) => ["ZSCORE", "fakes:seen", a.toLowerCase()]));
  const out: Record<string, number> = {};
  addresses.forEach((a, i) => { const v = r?.[i]; if (v !== null && v !== undefined) out[a.toLowerCase()] = Number(v); });
  return out;
}

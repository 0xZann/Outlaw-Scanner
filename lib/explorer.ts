import "server-only";
import { createPublicClient, getAddress, http, parseAbi } from "viem";
import { base } from "viem/chains";
import { analyze, quickGrade, type RawScan } from "./analyze.ts";
import { normaliseImage } from "./images.ts";
import { cached } from "./guard.ts";
import type { Report, TrendingToken } from "./types.ts";

export const CHAIN = { name: "Base", id: 8453, gecko: "base", dexscreener: "base", explorer: "https://basescan.org" };

const BLOCKSCOUT = process.env.BLOCKSCOUT_URL || "https://base.blockscout.com";
const GOPLUS = process.env.GOPLUS_URL || "https://api.gopluslabs.io";
const HONEYPOT = process.env.HONEYPOT_URL || "https://api.honeypot.is";
const DEXSCREENER = process.env.DEXSCREENER_URL || "https://api.dexscreener.com";
const GECKO = process.env.GECKOTERMINAL_URL || "https://api.geckoterminal.com";

async function getJson<T = any>(url: string, init: { headers?: Record<string, string>; timeout?: number; revalidate?: number } = {}): Promise<T | null> {
  try {
    const res = await fetch(url, {
      headers: { accept: "application/json", ...(init.headers ?? {}) },
      signal: AbortSignal.timeout(init.timeout ?? 9000),
      next: { revalidate: init.revalidate ?? 60 },
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

const blockscout = (path: string, timeout?: number) => {
  const key = process.env.BLOCKSCOUT_API_KEY;
  return key
    ? getJson(`https://api.blockscout.com/${CHAIN.id}/api/v2${path}`, { headers: { Authorization: `Bearer ${key}` }, timeout })
    : getJson(`${BLOCKSCOUT}/api/v2${path}`, { timeout });
};

async function goplusTokens(addresses: string[], revalidate = 60): Promise<Record<string, any> | null> {
  if (!addresses.length) return {};
  const headers: Record<string, string> = process.env.GOPLUS_ACCESS_TOKEN ? { Authorization: process.env.GOPLUS_ACCESS_TOKEN } : {};
  const data = await getJson<{ code?: number; result?: Record<string, any> }>(
    `${GOPLUS}/api/v1/token_security/${CHAIN.id}?contract_addresses=${addresses.map((a) => a.toLowerCase()).join(",")}`,
    { headers, timeout: 12000, revalidate },
  );
  if (!data || (data.code !== undefined && data.code !== 1) || !data.result) return null;
  const out: Record<string, any> = {};
  for (const [k, v] of Object.entries(data.result)) out[k.toLowerCase()] = v;
  return out;
}

export class ScanError extends Error {
  constructor(message: string, public status = 400) {
    super(message);
  }
}

export async function scanToken(input: string): Promise<Report> {
  return cached(`scan:${input.trim().toLowerCase()}`, 60_000, () => scanTokenFresh(input));
}

async function scanTokenFresh(input: string): Promise<Report> {
  let address: `0x${string}`;
  try {
    address = getAddress(input.trim());
  } catch {
    throw new ScanError("That doesn't look like a valid 0x token address.");
  }
  const lowerAddr = address.toLowerCase();
  const hpHeaders: Record<string, string> = process.env.HONEYPOT_API_KEY ? { "X-API-KEY": process.env.HONEYPOT_API_KEY } : {};

  const [gp, honeypot, explorerToken, explorerCounters, explorerAddress, dex] = await Promise.all([
    goplusTokens([address]),
    getJson(`${HONEYPOT}/v2/IsHoneypot?address=${address}&chainID=${CHAIN.id}`, { headers: hpHeaders, timeout: 15000 }),
    blockscout(`/tokens/${address}`),
    blockscout(`/tokens/${address}/counters`),
    blockscout(`/addresses/${address}`),
    getJson<{ pairs?: any[] }>(`${DEXSCREENER}/latest/dex/tokens/${address}`),
  ]);

  const goplus = gp ? gp[lowerAddr] ?? null : null;
  const pairs = dex ? (dex.pairs ?? []).filter((p) => p.chainId === CHAIN.dexscreener) : null;

  if (!goplus && !explorerToken && !(pairs && pairs.length) && !honeypot?.token) {
    if (explorerAddress && explorerAddress.is_contract === false) throw new ScanError("That's a wallet address, not a token contract.");
    throw new ScanError("No token found at that address on Base.", 404);
  }

  let creationTime: string | null = null;
  const tx = explorerAddress?.creation_transaction_hash ?? explorerAddress?.creation_tx_hash;
  if (tx) creationTime = (await blockscout(`/transactions/${tx}`, 5000))?.timestamp ?? null;

  const raw: RawScan = {
    address,
    chain: CHAIN.name,
    chainId: CHAIN.id,
    explorer: CHAIN.explorer,
    goplus,
    honeypot,
    explorerToken,
    explorerCounters,
    explorerAddress,
    creationTime,
    pairs,
  };
  const report = analyze(raw);
  if (!report.token.imageUrl) {
    const fromGecko = await getJson(`${GECKO}/api/v2/networks/${CHAIN.gecko}/tokens/${lowerAddr}`, { revalidate: 600, timeout: 5000 });
    const gImg = fromGecko?.data?.attributes?.image_url;
    if (goodImg(gImg)) report.token.imageUrl = gImg;
    else report.token.imageUrl = (await clankerImages([lowerAddr])).get(lowerAddr);
  }
  return report;
}

/** Trending or newest pools on Base from GeckoTerminal, with a quick GoPlus grade per token. */
const goodImg = (u: unknown): u is string => typeof u === "string" && u.startsWith("https://") && !/missing/i.test(u);

const rpc = createPublicClient({ chain: base, transport: http(process.env.RPC_URL || undefined, { batch: true, timeout: 8000 }) });
const IMAGE_ABI = parseAbi(["function imageUrl() view returns (string)"]);

/** Reads imageUrl() from Clanker-launched tokens (Clanker v3.1+, which includes Bankr launches). */
async function clankerImages(addresses: string[]): Promise<Map<string, string>> {
  const out = new Map<string, string>();
  await Promise.all(
    addresses.slice(0, 40).map(async (a) => {
      try {
        const v = await rpc.readContract({ address: a as `0x${string}`, abi: IMAGE_ABI, functionName: "imageUrl" });
        const img = normaliseImage(v);
        if (img) out.set(a.toLowerCase(), img);
      } catch {
        /* not a Clanker token, or RPC unavailable */
      }
    }),
  );
  return out;
}

/** Fills missing logos from DexScreener (up to 30 addresses per request). */
async function fillLogos(rows: TrendingToken[]) {
  const need = rows.filter((r) => !r.imageUrl).map((r) => r.address);
  for (let i = 0; i < need.length; i += 30) {
    const chunk = need.slice(i, i + 30);
    const data = await getJson<{ pairs?: any[] }>(`${DEXSCREENER}/latest/dex/tokens/${chunk.join(",")}`, { revalidate: 600 });
    const imgs = new Map<string, string>();
    for (const p of data?.pairs ?? []) {
      const a = String(p.baseToken?.address ?? "").toLowerCase();
      if (p.chainId === CHAIN.dexscreener && goodImg(p.info?.imageUrl) && !imgs.has(a)) imgs.set(a, p.info.imageUrl);
    }
    for (const r of rows) if (!r.imageUrl && imgs.has(r.address)) r.imageUrl = imgs.get(r.address);
  }
  const still = rows.filter((r) => !r.imageUrl).map((r) => r.address);
  if (still.length) {
    const onchain = await clankerImages(still);
    for (const r of rows) if (!r.imageUrl && onchain.has(r.address)) r.imageUrl = onchain.get(r.address);
  }
}

export async function listPools(kind: "trending" | "new", page = 1): Promise<TrendingToken[]> {
  const path = kind === "new" ? "new_pools" : "trending_pools";
  const pg = Math.max(1, Math.min(5, Math.floor(page) || 1));
  const data = await getJson<{ data?: any[]; included?: any[] }>(
    `${GECKO}/api/v2/networks/${CHAIN.gecko}/${path}?include=base_token,dex&page=${pg}`,
    { headers: { accept: "application/json;version=20230302" }, revalidate: 60 },
  );
  if (!data?.data) return [];
  const included = new Map((data.included ?? []).map((i) => [i.id, i]));
  const seen = new Set<string>();
  const rows: TrendingToken[] = [];
  for (const p of data.data) {
    const a = p.attributes ?? {};
    const baseId = p.relationships?.base_token?.data?.id;
    const tok = included.get(baseId)?.attributes ?? {};
    const address = String(tok.address ?? (typeof baseId === "string" ? baseId.split("_")[1] : "")).toLowerCase();
    if (!/^0x[0-9a-f]{40}$/.test(address) || seen.has(address)) continue;
    seen.add(address);
    const n = (v: unknown) => (v === null || v === undefined || v === "" ? null : Number.isFinite(Number(v)) ? Number(v) : null);
    rows.push({
      address,
      name: String(tok.name ?? a.name ?? "").slice(0, 60),
      symbol: String(tok.symbol ?? "").slice(0, 20),
      imageUrl: goodImg(tok.image_url) ? tok.image_url : undefined,
      priceUsd: n(a.base_token_price_usd),
      change1h: n(a.price_change_percentage?.h1),
      change24h: n(a.price_change_percentage?.h24),
      volume24h: n(a.volume_usd?.h24),
      liquidity: n(a.reserve_in_usd),
      fdv: n(a.fdv_usd),
      buys24h: n(a.transactions?.h24?.buys),
      sells24h: n(a.transactions?.h24?.sells),
      createdAt: a.pool_created_at ?? null,
      dex: included.get(p.relationships?.dex?.data?.id)?.attributes?.name ?? p.relationships?.dex?.data?.id ?? null,
      pool: String(a.address ?? ""),
    });
  }
  const top = rows.slice(0, 20);
  const [gp] = await Promise.all([goplusTokens(top.map((r) => r.address), 120), fillLogos(top)]);
  if (gp) for (const r of top) r.quick = quickGrade(gp[r.address]);
  return top;
}

export type SearchHit = { address: string; name: string; symbol: string; liquidity: number | null; imageUrl?: string };

export async function searchTokens(q: string): Promise<SearchHit[]> {
  const data = await getJson<{ pairs?: any[] }>(`${DEXSCREENER}/latest/dex/search?q=${encodeURIComponent(q.slice(0, 60))}`);
  const best = new Map<string, SearchHit>();
  for (const p of data?.pairs ?? []) {
    if (p.chainId !== CHAIN.dexscreener) continue;
    const t = p.baseToken ?? {};
    const address = String(t.address ?? "").toLowerCase();
    if (!/^0x[0-9a-f]{40}$/.test(address)) continue;
    const liq = Number(p.liquidity?.usd ?? 0) || 0;
    const prev = best.get(address);
    if (!prev || (prev.liquidity ?? 0) < liq) {
      best.set(address, {
        address,
        name: String(t.name ?? ""),
        symbol: String(t.symbol ?? ""),
        liquidity: liq,
        imageUrl: goodImg(p.info?.imageUrl) ? p.info.imageUrl : undefined,
      });
    }
  }
  const hits = [...best.values()].sort((a, b) => (b.liquidity ?? 0) - (a.liquidity ?? 0)).slice(0, 8);
  const missing = hits.filter((h) => !h.imageUrl).map((h) => h.address);
  if (missing.length) {
    const onchain = await clankerImages(missing);
    for (const h of hits) if (!h.imageUrl && onchain.has(h.address)) h.imageUrl = onchain.get(h.address);
  }
  return hits;
}

export type DeployedToken = { address: string; name: string; symbol: string; grade: string | null; createdAt: string | null };

/** Other contracts created by the same wallet, with a quick GoPlus grade for each. */
export async function deployerHistory(creator: string): Promise<DeployedToken[]> {
  let addr: string;
  try { addr = getAddress(creator).toLowerCase(); } catch { return []; }
  return cached(`deployer:${addr}`, 10 * 60_000, async () => {
    const data = await blockscout(`/addresses/${addr}/transactions?filter=from`);
    const created = (data?.items ?? [])
      .filter((t: any) => t?.created_contract?.hash)
      .map((t: any) => ({ address: String(t.created_contract.hash).toLowerCase(), name: String(t.created_contract.name ?? ""), createdAt: t.timestamp ?? null }))
      .slice(0, 15);
    if (!created.length) return [];
    const gp = await goplusTokens(created.map((c: any) => c.address), 600);
    return created.map((c: any) => {
      const g = gp?.[c.address];
      const q = quickGrade(g);
      return { address: c.address, name: String(g?.token_name || c.name || "Unknown"), symbol: String(g?.token_symbol || ""), grade: q ? q.grade : null, createdAt: c.createdAt };
    });
  });
}

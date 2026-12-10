import "server-only";
import { createPublicClient, defineChain, getAddress, http, parseAbi } from "viem";
import { cached } from "./guard.ts";
import { dexLogo, findStock, RH, STOCKS, stockLogo, type AgentStep, type Research, type RhRow } from "./robinhoodData.ts";
import { assess, gradeOf } from "./rhScore.ts";
export { parseBrief, RESEARCH_SYSTEM, ruleBrief } from "./rhScore.ts";

const DEX = process.env.DEXSCREENER_URL || "https://api.dexscreener.com";
const BLOCKSCOUT = process.env.RH_BLOCKSCOUT_URL || RH.explorer;

export class ResearchError extends Error {
  constructor(message: string, public status = 400) { super(message); }
}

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

const blockscout = (path: string) => {
  const key = process.env.BLOCKSCOUT_API_KEY;
  return key
    ? getJson(`https://api.blockscout.com/${RH.id}/api/v2${path}${path.includes("?") ? "&" : "?"}apikey=${encodeURIComponent(key)}`)
    : getJson(`${BLOCKSCOUT}/api/v2${path}`);
};

const robinhood = defineChain({
  id: RH.id,
  name: RH.name,
  nativeCurrency: { name: "Ether", symbol: "ETH", decimals: 18 },
  rpcUrls: { default: { http: [process.env.RH_RPC_URL || RH.rpc] } },
});
const rpc = createPublicClient({ chain: robinhood, transport: http(undefined, { batch: true, timeout: 8000 }) });
const ERC20 = parseAbi([
  "function name() view returns (string)",
  "function symbol() view returns (string)",
  "function decimals() view returns (uint8)",
  "function totalSupply() view returns (uint256)",
  "function owner() view returns (address)",
]);

const num = (v: unknown) => (v === null || v === undefined || v === "" ? null : Number.isFinite(Number(v)) ? Number(v) : null);
const goodImg = (u: unknown): u is string => typeof u === "string" && u.startsWith("https://");
const STABLE_OR_WRAPPED = new Set(["WETH", "ETH", "USDG", "USDC", "USDT", "WBTC"]);
const isStockName = (n: string) => /robinhood token|tokenized stock \(robinhood\)/i.test(n);
const stockByAddr = new Map(STOCKS.map((s) => [s.address, s]));

/** Collapse DexScreener pairs into one row per base token (deepest pool wins, liquidity and volume summed). */
function rowsFromPairs(pairs: any[]): RhRow[] {
  const by = new Map<string, { row: RhRow; best: number }>();
  for (const p of pairs) {
    if (p?.chainId !== RH.dexscreener) continue;
    const t = p.baseToken ?? {};
    const address = String(t.address ?? "").toLowerCase();
    if (!/^0x[0-9a-f]{40}$/.test(address)) continue;
    const liq = num(p.liquidity?.usd) ?? 0;
    const vol = num(p.volume?.h24) ?? 0;
    const prev = by.get(address);
    if (prev) {
      prev.row.pools += 1;
      prev.row.liquidity = (prev.row.liquidity ?? 0) + liq;
      prev.row.volume24h = (prev.row.volume24h ?? 0) + vol;
      prev.row.buys24h = (prev.row.buys24h ?? 0) + (num(p.txns?.h24?.buys) ?? 0);
      prev.row.sells24h = (prev.row.sells24h ?? 0) + (num(p.txns?.h24?.sells) ?? 0);
      if (!prev.row.imageUrl && goodImg(p.info?.imageUrl)) prev.row.imageUrl = p.info.imageUrl;
      if (liq <= prev.best) continue;
      prev.best = liq;
      Object.assign(prev.row, { priceUsd: num(p.priceUsd), change1h: num(p.priceChange?.h1), change24h: num(p.priceChange?.h24), dex: p.dexId ?? null, pair: String(p.pairAddress ?? ""), fdv: num(p.fdv) });
      continue;
    }
    const known = stockByAddr.get(address);
    by.set(address, {
      best: liq,
      row: {
        address,
        name: String(t.name ?? "").slice(0, 70),
        symbol: String(t.symbol ?? "").slice(0, 20),
        imageUrl: goodImg(p.info?.imageUrl) ? p.info.imageUrl : undefined,
        priceUsd: num(p.priceUsd),
        change1h: num(p.priceChange?.h1),
        change24h: num(p.priceChange?.h24),
        volume24h: vol,
        liquidity: liq,
        fdv: num(p.fdv),
        buys24h: num(p.txns?.h24?.buys),
        sells24h: num(p.txns?.h24?.sells),
        pools: 1,
        dex: p.dexId ?? null,
        pair: String(p.pairAddress ?? ""),
        createdAt: num(p.pairCreatedAt),
        stock: known ? { ticker: known.ticker, company: known.company } : undefined,
      },
    });
  }
  // Stock Tokens show the company's logo; other tokens fall back to DexScreener's CDN image.
  return [...by.values()].map(({ row }) => ({ ...row, imageUrl: row.stock ? stockLogo(row.stock.ticker) ?? row.imageUrl : row.imageUrl ?? dexLogo(row.address) }));
}

async function pairsForTokens(addresses: string[]): Promise<any[]> {
  const out: any[] = [];
  for (let i = 0; i < addresses.length; i += 30) {
    const data = await getJson<any[]>(`${DEX}/tokens/v1/${RH.dexscreener}/${addresses.slice(i, i + 30).join(",")}`);
    if (Array.isArray(data)) out.push(...data);
  }
  return out;
}

async function tokenPairs(address: string): Promise<any[]> {
  const data = await getJson<any[]>(`${DEX}/token-pairs/v1/${RH.dexscreener}/${address}`);
  return Array.isArray(data) ? data : [];
}

async function searchPairs(q: string): Promise<any[]> {
  const data = await getJson<{ pairs?: any[] }>(`${DEX}/latest/dex/search?q=${encodeURIComponent(q)}`);
  return (data?.pairs ?? []).filter((p) => p.chainId === RH.dexscreener);
}

/** Robinhood Stock Tokens with live on-chain market data. */
export function listStocks(): Promise<RhRow[]> {
  return cached("rh:stocks", 60_000, async () => {
    const [direct, found] = await Promise.all([pairsForTokens(STOCKS.map((s) => s.address)), searchPairs("Robinhood Token")]);
    const rows = rowsFromPairs([...direct, ...found]).filter((r) => r.stock);
    const seen = new Set(rows.map((r) => r.address));
    // Listed stocks with no pool yet still appear so the list is complete.
    for (const s of STOCKS) if (!seen.has(s.address)) rows.push({ address: s.address, name: `${s.company} • Robinhood Token`, symbol: s.ticker, imageUrl: stockLogo(s.ticker), priceUsd: null, change1h: null, change24h: null, volume24h: null, liquidity: null, fdv: null, buys24h: null, sells24h: null, pools: 0, dex: null, pair: "", createdAt: null, stock: { ticker: s.ticker, company: s.company } });
    return rows.sort((a, b) => (b.volume24h ?? -1) - (a.volume24h ?? -1));
  });
}

/** Non-stock tokens trading on Robinhood Chain, ranked by 24h volume. */
export function listTokens(): Promise<RhRow[]> {
  return cached("rh:tokens", 60_000, async () => {
    const topStocks = STOCKS.slice(0, 8).map((s) => s.address);
    const [usdg, wethSearch, hood, profiles, boosts, ...stockSides] = await Promise.all([
      tokenPairs(RH.usdg),
      searchPairs("WETH"),
      searchPairs("robinhood"),
      getJson<any[]>(`${DEX}/token-profiles/latest/v1`),
      getJson<any[]>(`${DEX}/token-boosts/top/v1`),
      ...topStocks.map(tokenPairs),
    ]);
    const weth = wethSearch.map((p) => (p.quoteToken?.symbol === "WETH" ? p.quoteToken.address : p.baseToken?.symbol === "WETH" ? p.baseToken.address : null)).find(Boolean);
    const wethPairs = weth ? await tokenPairs(String(weth).toLowerCase()) : [];
    const promoted = [...(profiles ?? []), ...(boosts ?? [])].filter((x) => x?.chainId === RH.dexscreener).map((x) => String(x.tokenAddress).toLowerCase());
    const promotedPairs = promoted.length ? await pairsForTokens([...new Set(promoted)].slice(0, 60)) : [];
    const all = [...usdg, ...wethSearch, ...hood, ...wethPairs, ...promotedPairs, ...stockSides.flat()];
    // A pair can be listed with either side as base; normalise so the meme token is the base.
    const flipped = all.map((p) => {
      const b = String(p.baseToken?.address ?? "").toLowerCase();
      const bSym = String(p.baseToken?.symbol ?? "");
      const baseIsQuoteLike = STABLE_OR_WRAPPED.has(bSym) || stockByAddr.has(b) || isStockName(String(p.baseToken?.name ?? ""));
      if (!baseIsQuoteLike) return p;
      const price = num(p.priceUsd), native = num(p.priceNative);
      return { ...p, baseToken: p.quoteToken, quoteToken: p.baseToken, priceUsd: price && native ? price / native : null, info: undefined };
    });
    return rowsFromPairs(flipped)
      .filter((r) => !r.stock && !STABLE_OR_WRAPPED.has(r.symbol) && !isStockName(r.name))
      .sort((a, b) => (b.volume24h ?? 0) - (a.volume24h ?? 0))
      .slice(0, 60);
  });
}

let officialCreator: Promise<string | null> | null = null;
/** The deployer of a known Stock Token, used to recognise official ones not in the static list. */
function stockDeployer(): Promise<string | null> {
  officialCreator ??= blockscout(`/addresses/${STOCKS[0].address}`).then((a) => {
    const c = a?.creator_address_hash ? String(a.creator_address_hash).toLowerCase() : null;
    if (!c) officialCreator = null; // retry next time instead of caching a failure
    return c;
  });
  return officialCreator;
}

async function resolve(query: string, steps: AgentStep[]): Promise<string> {
  const q = query.trim();
  if (/^0x[0-9a-fA-F]{40}$/.test(q)) {
    steps.push({ label: "Read the input", ok: true, detail: "Contract address given." });
    return q.toLowerCase();
  }
  const stock = findStock(q);
  if (stock) {
    steps.push({ label: "Read the input", ok: true, detail: `${stock.ticker} matched the official ${stock.company} Stock Token.` });
    return stock.address;
  }
  const hits = rowsFromPairs(await searchPairs(q.replace(/^\$/, ""))).sort((a, b) => (b.liquidity ?? 0) - (a.liquidity ?? 0));
  if (!hits.length) throw new ResearchError(`Nothing called "${q.slice(0, 40)}" is trading on Robinhood Chain. Try a ticker like TSLA or paste a contract address.`, 404);
  steps.push({ label: "Read the input", ok: true, detail: `Searched "${q.slice(0, 40)}" and picked ${hits[0].symbol}, the deepest pool of ${hits.length} match${hits.length === 1 ? "" : "es"}.` });
  return hits[0].address;
}

export function research(query: string): Promise<Omit<Research, "brief" | "briefSource">> {
  return cached(`rh:research:${query.trim().toLowerCase()}`, 60_000, () => researchFresh(query));
}

async function researchFresh(query: string): Promise<Omit<Research, "brief" | "briefSource">> {
  const steps: AgentStep[] = [];
  const address = await resolve(query, steps);
  const addr = getAddress(address);

  const onchain = async () => {
    const calls = ["name", "symbol", "decimals", "totalSupply", "owner"] as const;
    const res = await Promise.all(calls.map((fn) => rpc.readContract({ address: addr, abi: ERC20, functionName: fn }).catch(() => undefined)));
    return Object.fromEntries(calls.map((c, i) => [c, res[i]])) as Record<(typeof calls)[number], unknown>;
  };
  const [pairs, chain, bsToken, bsCounters, bsAddr, bsHolders, deployer] = await Promise.all([
    pairsForTokens([address]),
    onchain(),
    blockscout(`/tokens/${address}`),
    blockscout(`/tokens/${address}/counters`),
    blockscout(`/addresses/${address}`),
    blockscout(`/tokens/${address}/holders`),
    stockDeployer(),
  ]);

  const mine = pairs.filter((p) => String(p.baseToken?.address ?? "").toLowerCase() === address || String(p.quoteToken?.address ?? "").toLowerCase() === address);
  const asBase = mine.map((p) => {
    if (String(p.baseToken?.address ?? "").toLowerCase() === address) return p;
    const price = num(p.priceUsd), native = num(p.priceNative);
    return { ...p, baseToken: p.quoteToken, quoteToken: p.baseToken, priceUsd: price && native ? price / native : null };
  });
  const row = rowsFromPairs(asBase)[0];

  const known = stockByAddr.get(address);
  const name = String(chain.name ?? bsToken?.name ?? (known ? `${known.company} • Robinhood Token` : row?.name) ?? "Unknown token");
  const symbol = String(chain.symbol ?? bsToken?.symbol ?? row?.symbol ?? "?");
  const decimals = chain.decimals !== undefined ? Number(chain.decimals) : num(bsToken?.decimals);
  const supplyRaw = chain.totalSupply !== undefined ? Number(chain.totalSupply as bigint) : num(bsToken?.total_supply);
  const totalSupply = supplyRaw !== null && decimals !== null ? supplyRaw / 10 ** decimals : null;

  if (!row && !bsToken && chain.symbol === undefined) {
    if (bsAddr && bsAddr.is_contract === false) throw new ResearchError("That's a wallet address, not a token contract.");
    throw new ResearchError("No token found at that address on Robinhood Chain.", 404);
  }
  steps.push({ label: "Read the contract on-chain", ok: chain.symbol !== undefined, detail: chain.symbol !== undefined ? `${name} ($${symbol}), ${decimals ?? "?"} decimals.` : "RPC did not answer; using explorer data." });
  steps.push({ label: "Pulled every pool", ok: !!row, detail: row ? `${row.pools} pool${row.pools === 1 ? "" : "s"} with $${Math.round(row.liquidity ?? 0).toLocaleString("en-US")} liquidity.` : "No trading pools found." });

  const creator = bsAddr?.creator_address_hash ? String(bsAddr.creator_address_hash).toLowerCase() : null;
  const listed = stockByAddr.get(address);
  const claimsStock = isStockName(name) || isStockName(row?.name ?? "");
  const official = listed ? true : claimsStock ? (creator && deployer ? creator === deployer : null) : null;
  const kind: Research["kind"] = listed || (claimsStock && official) ? "stock" : "token";
  const stock = listed ? { ticker: listed.ticker, company: listed.company } : claimsStock && official ? { ticker: symbol, company: name.split("•")[0].replace(/tokenized stock.*$/i, "").trim() } : undefined;
  steps.push({ label: "Checked the issuer", ok: official !== false, detail: listed ? "Address matches an official Robinhood Stock Token." : claimsStock ? (official ? "Same deployer as official Stock Tokens." : official === false ? "Name claims Robinhood, deployer does not match." : "Could not confirm the deployer.") : "Not a Stock Token." });

  const holders = num(bsCounters?.token_holders_count) ?? num(bsToken?.holders_count) ?? num(bsToken?.holders);
  const poolAddrs = new Set(asBase.map((p) => String(p.pairAddress ?? "").toLowerCase()));
  let top10Pct: number | null = null;
  if (Array.isArray(bsHolders?.items) && supplyRaw) {
    const top = bsHolders.items.filter((h: any) => !poolAddrs.has(String(h.address?.hash ?? "").toLowerCase())).slice(0, 10);
    top10Pct = (top.reduce((s: number, h: any) => s + Number(h.value ?? 0), 0) / supplyRaw) * 100;
  }
  steps.push({ label: "Mapped holders", ok: holders !== null, detail: holders !== null ? `${holders.toLocaleString("en-US")} holders${top10Pct !== null ? `, top 10 wallets hold ${top10Pct.toFixed(1)}% (pools excluded)` : ""}.` : "Explorer did not return holders." });

  const owner = typeof chain.owner === "string" ? chain.owner.toLowerCase() : null;
  const renounced = owner ? /^0x0{40}$|^0x0{36}dead$/.test(owner) : null;
  const verified = bsAddr ? Boolean(bsAddr.is_verified) : null;
  const proxy = bsAddr ? Boolean(bsAddr.implementations?.length || bsAddr.proxy_type) : null;
  steps.push({ label: "Inspected contract controls", ok: bsAddr !== null, detail: bsAddr ? `${verified ? "Verified source" : "Unverified source"}${proxy ? ", upgradeable proxy" : ""}${owner ? (renounced ? ", ownership renounced" : ", has an owner") : ""}.` : "Explorer unavailable." });

  const prices = asBase.filter((p) => (num(p.liquidity?.usd) ?? 0) > 1000).map((p) => num(p.priceUsd)).filter((x): x is number => !!x);
  const spreadPct = prices.length > 1 ? ((Math.max(...prices) - Math.min(...prices)) / Math.min(...prices)) * 100 : null;
  const ageHours = row?.createdAt ? (Date.now() - Math.min(...asBase.map((p) => num(p.pairCreatedAt) ?? Date.now()))) / 3_600_000 : null;

  const market: Research["market"] = {
    priceUsd: row?.priceUsd ?? null, change1h: row?.change1h ?? null, change24h: row?.change24h ?? null, volume24h: row?.volume24h ?? null,
    liquidity: row?.liquidity ?? null, fdv: row?.fdv ?? null, buys24h: row?.buys24h ?? null, sells24h: row?.sells24h ?? null, ageHours, spreadPct,
    pools: asBase
      .map((p) => ({ dex: `${p.dexId ?? "dex"}${p.labels?.length ? ` ${p.labels[0]}` : ""}`, pair: String(p.pairAddress ?? ""), quote: String(p.quoteToken?.symbol ?? "?"), liquidity: num(p.liquidity?.usd), priceUsd: num(p.priceUsd), volume24h: num(p.volume?.h24) }))
      .sort((a, b) => (b.liquidity ?? 0) - (a.liquidity ?? 0))
      .slice(0, 8),
  };
  const contract: Research["contract"] = { verified, proxy, creator, owner, renounced, holders, top10Pct };
  const { signals, score } = assess(kind, official, claimsStock, market, contract);
  steps.push({ label: "Scored the risk", ok: true, detail: `${signals.filter((s) => s.level === "bad").length} serious, ${signals.filter((s) => s.level === "warn").length} caution, ${signals.filter((s) => s.level === "good").length} clean.` });

  return {
    query, address, kind, official, stock,
    token: { name, symbol, decimals, totalSupply, imageUrl: stock ? stockLogo(stock.ticker) ?? row?.imageUrl : row?.imageUrl ?? dexLogo(address) },
    market, contract, signals, score,
    grade: gradeOf(score),
    steps,
    links: { explorer: `${RH.explorer}/token/${address}`, dexscreener: `https://dexscreener.com/${RH.dexscreener}/${address}` },
    generatedAt: new Date().toISOString(),
  };
}


export type Hit = { address: string; name: string; symbol: string; liquidity: number | null; imageUrl?: string; stock?: string };

/** Name / ticker search across Robinhood Chain pairs. */
export async function searchTokens(q: string): Promise<Hit[]> {
  const v = q.trim().replace(/^\$/, "").slice(0, 60);
  const stock = findStock(v);
  const rows = rowsFromPairs(await searchPairs(v)).sort((a, b) => (b.liquidity ?? 0) - (a.liquidity ?? 0)).slice(0, 8);
  const hits: Hit[] = rows.map((r) => ({ address: r.address, name: r.stock ? r.stock.company : r.name, symbol: r.stock ? r.stock.ticker : r.symbol, liquidity: r.liquidity, imageUrl: r.imageUrl, stock: r.stock?.ticker }));
  if (stock && !hits.some((h) => h.address === stock.address)) hits.unshift({ address: stock.address, name: stock.company, symbol: stock.ticker, liquidity: null, stock: stock.ticker, imageUrl: stockLogo(stock.ticker) });
  return hits;
}

export type Fake = RhRow & { reason: "name" | "ticker"; imitates: string; creator: string | null; firstSeen: number | null };
const TICKERS = new Set(STOCKS.map((x) => x.ticker));

/**
 * Live impostor sweep: tokens on Robinhood Chain that use Robinhood's Stock Token naming or copy a
 * Stock Token ticker, but were not deployed by Robinhood's Stock Token deployer.
 */
export function listFakes(): Promise<Fake[]> {
  return cached("rh:fakes", 5 * 60_000, async () => {
    const queries = ["Robinhood Token", "Tokenized Stock", "Robinhood", ...STOCKS.slice(0, 10).map((x) => x.ticker)];
    const pairs = (await Promise.all(queries.map(searchPairs))).flat();
    const candidates = rowsFromPairs(pairs)
      .filter((r) => !r.stock && (isStockName(r.name) || TICKERS.has(r.symbol.replace(/^\$/, "").toUpperCase())))
      .sort((a, b) => (b.liquidity ?? 0) - (a.liquidity ?? 0))
      .slice(0, 25);
    if (!candidates.length) return [];
    const official = await stockDeployer();
    const creators = await Promise.all(candidates.map((c) => blockscout(`/addresses/${c.address}`).then((a) => (a?.creator_address_hash ? String(a.creator_address_hash).toLowerCase() : null))));
    const out: Fake[] = [];
    candidates.forEach((c, i) => {
      const creator = creators[i];
      if (official && creator && creator === official) return; // a real Stock Token we don't list yet
      const claimsName = isStockName(c.name);
      const sym = c.symbol.replace(/^\$/, "").toUpperCase();
      const target = STOCKS.find((x) => x.ticker === sym) ?? STOCKS.find((x) => c.name.toLowerCase().includes(x.company.toLowerCase().split(" ")[0]));
      out.push({ ...c, imageUrl: dexLogo(c.address), reason: claimsName ? "name" : "ticker", imitates: target ? `${target.company} (${target.ticker})` : "a Robinhood Stock Token", creator, firstSeen: null });
    });
    return out;
  });
}

import { analyze, quickGrade, type RawScan } from "./analyze.ts";
import type { Report, TrendingToken } from "./types.ts";

/** Made-up data for tests, demos and the preview build. Not real tokens. */
export const SAMPLE_ADDRESS = "0x5a3b9c2d1e0f4a6b8c7d9e1f2a3b4c5d6e7fcccc";
const CREATOR = "0x9f8e7d6c5b4a39281706f5e4d3c2b1a098765432";
const NOW = new Date("2026-11-28T14:00:00Z");

export const SAMPLE_RAW: RawScan = {
  address: SAMPLE_ADDRESS,
  chain: "Base",
  chainId: 8453,
  explorer: "https://basescan.org",
  now: NOW,
  goplus: {
    token_name: "Sleepy Cat",
    token_symbol: "NAPS",
    total_supply: "100000000000",
    holder_count: "4120",
    is_open_source: "1",
    is_proxy: "0",
    is_mintable: "0",
    owner_address: "",
    creator_address: CREATOR,
    creator_percent: "0.031",
    hidden_owner: "0",
    can_take_back_ownership: "0",
    owner_change_balance: "0",
    selfdestruct: "0",
    external_call: "0",
    is_honeypot: "0",
    buy_tax: "0.01",
    sell_tax: "0.01",
    cannot_buy: "0",
    cannot_sell_all: "0",
    slippage_modifiable: "0",
    personal_slippage_modifiable: "0",
    transfer_pausable: "0",
    is_blacklisted: "0",
    is_whitelisted: "0",
    trading_cooldown: "0",
    anti_whale_modifiable: "0",
    lp_holder_count: "1",
    lp_holders: [{ address: "0x1111111111111111111111111111111111111111", tag: "Clanker LP Locker", is_contract: 1, percent: "1", is_locked: 1 }],
    holders: [
      { address: "0x2222222222222222222222222222222222222222", tag: "UniswapV4 PoolManager", is_contract: 1, percent: "0.612", is_locked: 0 },
      { address: "0x3333333333333333333333333333333333333a01", is_contract: 0, percent: "0.052", is_locked: 0 },
      { address: CREATOR, is_contract: 0, percent: "0.031", is_locked: 0 },
      { address: "0x3333333333333333333333333333333333333a02", is_contract: 0, percent: "0.028", is_locked: 0 },
      { address: "0x000000000000000000000000000000000000dead", is_contract: 0, percent: "0.025", is_locked: 0 },
      { address: "0x3333333333333333333333333333333333333a03", is_contract: 0, percent: "0.019", is_locked: 0 },
      { address: "0x3333333333333333333333333333333333333a04", is_contract: 0, percent: "0.017", is_locked: 0 },
      { address: "0x3333333333333333333333333333333333333a05", is_contract: 0, percent: "0.014", is_locked: 0 },
      { address: "0x3333333333333333333333333333333333333a06", is_contract: 0, percent: "0.012", is_locked: 0 },
      { address: "0x3333333333333333333333333333333333333a07", is_contract: 0, percent: "0.011", is_locked: 0 },
    ],
  },
  honeypot: {
    token: { name: "Sleepy Cat", symbol: "NAPS", decimals: 18, totalHolders: 4120 },
    simulationSuccess: true,
    honeypotResult: { isHoneypot: false },
    simulationResult: { buyTax: 1, sellTax: 1, transferTax: 0 },
    contractCode: { openSource: true, isProxy: false },
    pair: { pair: { name: "Uniswap V4: NAPS-WETH", address: "0x4444444444444444444444444444444444444444" }, liquidity: 184500 },
  },
  explorerAddress: { is_contract: true, is_verified: true, creator_address_hash: CREATOR, creation_transaction_hash: "0xabc" },
  creationTime: "2026-11-25T09:12:00Z",
  pairs: [
    {
      chainId: "base",
      dexId: "uniswap",
      url: "https://dexscreener.com/base/0x4444444444444444444444444444444444444444",
      pairAddress: "0x4444444444444444444444444444444444444444",
      baseToken: { address: SAMPLE_ADDRESS, name: "Sleepy Cat", symbol: "NAPS" },
      priceUsd: "0.0000214",
      priceChange: { h24: 38.6 },
      volume: { h24: 912000 },
      liquidity: { usd: 184500 },
      fdv: 2140000,
      marketCap: 2140000,
      txns: { h24: { buys: 5210, sells: 3880 } },
      pairCreatedAt: Date.parse("2026-11-25T09:13:00Z"),
      info: { websites: [{ label: "Website", url: "https://example.com" }], socials: [{ type: "twitter", url: "https://x.com/example" }] },
    },
  ],
};

/** A deliberately dangerous token for tests. */
export const DANGER_RAW: RawScan = {
  ...SAMPLE_RAW,
  address: "0x6666666666666666666666666666666666666666",
  goplus: {
    ...SAMPLE_RAW.goplus,
    token_name: "Free Money",
    token_symbol: "FREE",
    is_open_source: "0",
    owner_address: "0x7777777777777777777777777777777777777777",
    is_mintable: "1",
    slippage_modifiable: "1",
    transfer_pausable: "1",
    sell_tax: "0.35",
    lp_holders: [{ address: "0x8888888888888888888888888888888888888888", is_contract: 0, percent: "0.95", is_locked: 0 }],
  },
  honeypot: { simulationSuccess: true, honeypotResult: { isHoneypot: false }, simulationResult: { buyTax: 5, sellTax: 35, transferTax: 0 } },
  pairs: [{ ...SAMPLE_RAW.pairs![0], baseToken: { address: "0x6666666666666666666666666666666666666666" }, liquidity: { usd: 3200 }, pairCreatedAt: Date.parse("2026-11-28T13:30:00Z") }],
};

export function sampleReport(): Report {
  const r = analyze(SAMPLE_RAW);
  return { ...r, token: { ...r.token, imageUrl: logo(0) }, sample: true };
}

/** Tiny made-up logos as data URIs so the preview (which can't load remote images) still shows logos. */
const SHAPES = [
  '<circle cx="32" cy="34" r="14" fill="FG"/><path d="M18 24l6-10 6 8M46 24l-6-10-6 8" fill="FG"/>',
  '<path d="M10 40c8-10 16-10 22 0s14 10 22 0" stroke="FG" stroke-width="6" fill="none"/><circle cx="44" cy="22" r="6" fill="FG"/>',
  '<ellipse cx="32" cy="36" rx="16" ry="12" fill="FG"/><circle cx="26" cy="32" r="3" fill="BG"/><circle cx="38" cy="32" r="3" fill="BG"/>',
  '<rect x="18" y="18" width="28" height="28" rx="4" fill="FG"/><rect x="26" y="26" width="12" height="12" fill="BG"/>',
  '<path d="M32 12l18 32H14z" fill="FG"/><circle cx="32" cy="34" r="5" fill="BG"/>',
  '<path d="M32 50c-14-8-18-22-8-30 4 6 8 6 8 0 0 6 4 6 8 0 10 8 6 22-8 30z" fill="FG"/>',
  '<circle cx="32" cy="32" r="16" fill="none" stroke="FG" stroke-width="6"/><circle cx="32" cy="32" r="5" fill="FG"/>',
  '<path d="M16 46l16-30 16 30M22 36h20" stroke="FG" stroke-width="6" fill="none" stroke-linejoin="round"/>',
];
const PALETTE = [["#f59e0b", "#1f1300"], ["#0ea5e9", "#03263a"], ["#f97316", "#2a1000"], ["#a78bfa", "#1a1033"], ["#22c55e", "#052e16"], ["#84cc16", "#1a2e05"], ["#38bdf8", "#082f49"], ["#ef4444", "#3b0a0a"]];
function logo(i: number) {
  const [bg, fg] = PALETTE[i % PALETTE.length];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="${bg}"/>${SHAPES[i % SHAPES.length].replace(/FG/g, fg).replace(/BG/g, bg)}</svg>`;
  return "data:image/svg+xml;base64," + (typeof btoa === "function" ? btoa(svg) : Buffer.from(svg).toString("base64"));
}

const T = (name: string, symbol: string, i: number, extra: Partial<TrendingToken>): TrendingToken => ({
  imageUrl: logo(i),
  address: `0x${(i + 10).toString(16).padStart(2, "0").repeat(20)}`,
  name, symbol, priceUsd: null, change1h: null, change24h: null, volume24h: null, liquidity: null, fdv: null,
  buys24h: null, sells24h: null, createdAt: null, dex: "Uniswap V4", pool: "", quick: null, ...extra,
});

/** Made-up rows for the preview build's trending tables. */
export function sampleTrending(kind: "trending" | "new"): TrendingToken[] {
  const g = (sell: string, extra: Record<string, string> = {}) => quickGrade({ is_open_source: "1", buy_tax: "0.01", sell_tax: sell, owner_address: "", ...extra });
  const rows = [
    T("Sleepy Cat", "NAPS", 0, { priceUsd: 0.0000214, change1h: 4.2, change24h: 38.6, volume24h: 912000, liquidity: 184500, fdv: 2140000, buys24h: 5210, sells24h: 3880, quick: g("0.01") }),
    T("Blue Harbor", "HRBR", 1, { priceUsd: 0.00318, change1h: -1.8, change24h: 12.1, volume24h: 2410000, liquidity: 802000, fdv: 31800000, buys24h: 9320, sells24h: 8710, quick: g("0") }),
    T("Onchain Otter", "OTTR", 2, { priceUsd: 0.000091, change1h: 9.5, change24h: 214.3, volume24h: 1320000, liquidity: 96000, fdv: 910000, buys24h: 7110, sells24h: 4020, quick: g("0.01") }),
    T("Pixel Pigeon", "COO", 3, { priceUsd: 0.0000037, change1h: -6.1, change24h: -22.4, volume24h: 288000, liquidity: 41200, fdv: 370000, buys24h: 1960, sells24h: 2410, quick: g("0.08", { slippage_modifiable: "1", owner_address: "0x1234567890123456789012345678901234567890" }) }),
    T("Gas Goblin", "GOBL", 4, { priceUsd: 0.00042, change1h: 2.2, change24h: 7.9, volume24h: 640000, liquidity: 233000, fdv: 4200000, buys24h: 3100, sells24h: 2950, quick: g("0") }),
    T("Moon Lettuce", "LTTC", 5, { priceUsd: 0.0000008, change1h: 31.4, change24h: 480.2, volume24h: 410000, liquidity: 18800, fdv: 80000, buys24h: 2840, sells24h: 610, quick: g("0.99") }),
    T("Coral Index", "CRL", 6, { priceUsd: 0.0151, change1h: 0.4, change24h: 3.3, volume24h: 1890000, liquidity: 1240000, fdv: 15100000, buys24h: 4100, sells24h: 3980, quick: g("0") }),
    T("Rug Radar", "RRDR", 7, { priceUsd: 0.000012, change1h: -12.6, change24h: -48.1, volume24h: 92000, liquidity: 6400, fdv: 120000, buys24h: 420, sells24h: 1290, quick: g("0.12", { is_mintable: "1", owner_address: "0x1234567890123456789012345678901234567890" }) }),
  ];
  if (kind === "new") {
    return rows.slice(2).reverse().map((r, i) => ({ ...r, createdAt: new Date(NOW.getTime() - (i + 1) * 9 * 60000).toISOString(), volume24h: (r.volume24h ?? 0) / 20, liquidity: (r.liquidity ?? 0) / 6 }));
  }
  return rows.map((r, i) => ({ ...r, createdAt: new Date(NOW.getTime() - (i + 2) * 7.3 * 3.6e6).toISOString() }));
}

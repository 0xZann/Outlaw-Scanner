import { STOCKS, stockLogo, type Research, type RhRow } from "./robinhoodData.ts";

/** Sample data for the hosted preview build only (no server there). */
const H = 3_600_000;
const now = Date.UTC(2026, 11, 10, 6, 0);

const STOCK_PX: Record<string, [number, number, number, number]> = {
  SPY: [761.4, -0.12, 346_000, 20_800_000], NVDA: [211.19, -0.75, 351_000, 19_100_000], SPCX: [144.43, -1.13, 504_000, 9_800_000],
  META: [641.24, 0.94, 8_900, 2_300_000], TSLA: [371.24, -1.02, 64_000, 1_600_000], AAPL: [343.11, -0.05, 99_000, 4_000_000],
  MSTR: [145.11, 0.54, 3_000, 5_900_000], GOOGL: [338.2, 0.31, 41_000, 3_200_000], CRCL: [49.83, 1.8, 88_000, 1_690_000], GME: [18.08, -0.36, 5_300, 1_400_000],
};

export function rhSampleRows(kind: "stocks" | "tokens"): RhRow[] {
  if (kind === "stocks") {
    return STOCKS.slice(0, 14).map((s, i) => {
      const [p, c, v, l] = STOCK_PX[s.ticker] ?? [50 + i * 7.3, (i % 3) - 1, 2_000 + i * 900, 150_000 + i * 40_000];
      return { address: s.address, name: `${s.company} • Robinhood Token`, symbol: s.ticker, imageUrl: stockLogo(s.ticker), priceUsd: p, change1h: c / 4, change24h: c, volume24h: v, liquidity: l, fdv: null, buys24h: 120 + i * 13, sells24h: 110 + i * 11, pools: 2 + (i % 4), dex: "uniswap", pair: s.address, createdAt: now - 160 * 24 * H, stock: { ticker: s.ticker, company: s.company } };
    }).sort((a, b) => (b.volume24h ?? 0) - (a.volume24h ?? 0));
  }
  const memes: [string, string, number, number, number, number, number][] = [
    ["CLAWDE", "CLAWDE", 0.002221, 38.2, 1_240_000, 432_588, 52],
    ["AI", "Artificial Inu", 0.02044, 12.4, 980_000, 1_145_915, 140],
    ["MEME", "A Meme Coin", 0.005843, -8.1, 610_000, 1_051_468, 300],
    ["FOX", "The Fox", 0.00004102, 146, 402_000, 7_600, 9],
    ["BONER", "Boner Coin", 0.003078, 4.2, 320_000, 418_188, 220],
    ["MONITOR", "The Situation", 0.0005156, -21.7, 214_000, 223_001, 31],
    ["SCHIFFY", "SCHIFFY", 0.0008726, 61.2, 188_000, 236_358, 18],
    ["POOCH", "Pooch", 0.00004715, 15.5, 112_000, 44_000, 21],
    ["CASHCAT", "Cash Cat", 0.00002211, -44, 90_000, 31_000, 6],
    ["TENDIES", "Tendies", 0.0001107, 383, 76_000, 12_400, 3],
  ];
  return memes.map(([sym, name, p, c, v, l, age], i) => ({
    address: `0x${(i + 1).toString(16).padStart(2, "0")}a1b2c3d4e5f60718293a4b5c6d7e8f9012345e18`.slice(0, 42), name, symbol: sym, priceUsd: p, change1h: c / 6, change24h: c, volume24h: v, liquidity: l, fdv: l * 3.1, buys24h: 400 - i * 30, sells24h: i === 3 ? 0 : 360 - i * 30, pools: 1 + (i % 3), dex: "uniswap", pair: "", createdAt: now - age * H,
  }));
}

export function rhSampleResearch(q: string): Research {
  const stock = STOCKS.find((s) => s.ticker === q.trim().replace(/^\$/, "").toUpperCase()) ?? STOCKS[0];
  const [p, c, v, l] = STOCK_PX[stock.ticker] ?? [100, 0.4, 20_000, 500_000];
  return {
    query: q, address: stock.address, kind: "stock", official: true, stock: { ticker: stock.ticker, company: stock.company },
    token: { name: `${stock.company} • Robinhood Token`, symbol: stock.ticker, decimals: 18, totalSupply: 18_240.5, imageUrl: stockLogo(stock.ticker) },
    market: { priceUsd: p, change1h: c / 4, change24h: c, volume24h: v, liquidity: l, fdv: null, buys24h: 412, sells24h: 389, ageHours: 3800, spreadPct: 0.42,
      pools: [{ dex: "uniswap v3", pair: "0x1", quote: "USDG", liquidity: l * 0.7, priceUsd: p, volume24h: v * 0.8 }, { dex: "uniswap v4", pair: "0x2", quote: "WETH", liquidity: l * 0.3, priceUsd: p * 1.004, volume24h: v * 0.2 }] },
    contract: { verified: true, proxy: true, creator: "0x9f3a…c210", owner: null, renounced: null, holders: 4_812, top10Pct: 22.4 },
    signals: [
      { level: "good", title: "Official Robinhood Stock Token", detail: "Issued by Robinhood Assets (Jersey) Limited as a tokenised debt security tracking the underlying share." },
      { level: "info", title: "Not available everywhere", detail: "Stock Tokens are not offered in the US, UK, Canada, Switzerland or the UAE, and minting follows Robinhood's tokenization windows." },
    ],
    score: 6, grade: "Low",
    brief: [
      { label: "Overview", text: `${stock.ticker} is the official Robinhood Stock Token for ${stock.company}, an ERC-20 on Robinhood Chain that tracks the underlying share.` },
      { label: "Market", text: "It trades across 2 pools with healthy liquidity. The two pools agree on price within half a percent." },
      { label: "Risks", text: "The contract is upgradeable by the issuer, which is normal for a regulated security token. Off-hours pool prices can drift from the last market close." },
      { label: "Bottom line", text: "Low risk on the checks Outlaw ran. Sample data in this preview. Not financial advice." },
    ],
    briefSource: "rules",
    steps: [
      { label: "Read the input", ok: true, detail: `${stock.ticker} matched the official ${stock.company} Stock Token.` },
      { label: "Read the contract on-chain", ok: true, detail: `${stock.company} • Robinhood Token ($${stock.ticker}), 18 decimals.` },
      { label: "Pulled every pool", ok: true, detail: "2 pools found." },
      { label: "Checked the issuer", ok: true, detail: "Address matches an official Robinhood Stock Token." },
      { label: "Mapped holders", ok: true, detail: "4,812 holders, top 10 wallets hold 22.4% (pools excluded)." },
      { label: "Inspected contract controls", ok: true, detail: "Verified source, upgradeable proxy." },
      { label: "Scored the risk", ok: true, detail: "0 serious, 0 caution, 1 clean." },
    ],
    links: { explorer: `https://robinhoodchain.blockscout.com/token/${stock.address}`, dexscreener: `https://dexscreener.com/robinhood/${stock.address}` },
    generatedAt: new Date(now).toISOString(),
  };
}

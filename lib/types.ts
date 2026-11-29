export type Level = "critical" | "bad" | "warn" | "good" | "info";
export type Category = "trading" | "contract" | "ownership" | "liquidity" | "holders" | "market" | "data";
export type Grade = "Low" | "Medium" | "High" | "Critical";

export type Finding = {
  id: string;
  category: Category;
  level: Level;
  title: string;
  detail: string;
  points: number;
};

export type Holder = {
  address: string;
  label?: string;
  tag?: "creator" | "owner" | "burn" | "pool" | "locked" | "contract";
  isContract: boolean;
  percent: number;
};

export type Source = { name: string; ok: boolean; note?: string };

export type Security = {
  honeypot: boolean | null;
  honeypotReason?: string;
  simulated: boolean;
  buyTax: number | null; // percent
  sellTax: number | null;
  transferTax: number | null;
  openSource: boolean | null;
  proxy: boolean | null;
  mintable: boolean | null;
  hiddenOwner: boolean | null;
  takeBackOwnership: boolean | null;
  ownerChangeBalance: boolean | null;
  selfdestruct: boolean | null;
  externalCall: boolean | null;
  blacklist: boolean | null;
  whitelist: boolean | null;
  pausable: boolean | null;
  cooldown: boolean | null;
  slippageModifiable: boolean | null;
  antiWhale: boolean | null;
  cannotBuy: boolean | null;
  cannotSellAll: boolean | null;
  airdropScam: boolean | null;
  trusted: boolean | null;
};

export type Report = {
  address: string;
  chain: string;
  chainId: number;
  explorer: string;
  scannedAt: string;
  token: { name: string; symbol: string; decimals: number | null; totalSupply: number | null; imageUrl?: string };
  owner: { address: string | null; renounced: boolean | null };
  creator: { address: string | null; percent: number | null; createdAt: string | null };
  security: Security;
  liquidity: { usd: number | null; lockedPercent: number | null; lpHolders: number | null; dex: string | null; pair: string | null; pairAgeHours: number | null };
  market: {
    priceUsd: number | null;
    change24h: number | null;
    volume24h: number | null;
    fdv: number | null;
    marketCap: number | null;
    buys24h: number | null;
    sells24h: number | null;
    links: { label: string; url: string }[];
  };
  stats: { holders: number | null; top10Percent: number | null; ageHours: number | null; clanker: boolean };
  holders: Holder[];
  findings: Finding[];
  score: number;
  grade: Grade;
  sources: Source[];
  confidence: "High" | "Medium" | "Low";
  sample?: boolean;
};

export type TrendingToken = {
  address: string;
  name: string;
  symbol: string;
  imageUrl?: string;
  priceUsd: number | null;
  change1h: number | null;
  change24h: number | null;
  volume24h: number | null;
  liquidity: number | null;
  fdv: number | null;
  buys24h: number | null;
  sells24h: number | null;
  createdAt: string | null;
  dex: string | null;
  pool: string;
  quick?: { grade: Grade | "Honeypot"; buyTax: number | null; sellTax: number | null } | null;
};

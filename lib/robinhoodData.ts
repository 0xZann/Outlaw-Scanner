/** Shared (client + server) Robinhood Chain constants and types. */

export const RH = {
  name: "Robinhood Chain",
  id: 4663,
  dexscreener: "robinhood",
  explorer: "https://robinhoodchain.blockscout.com",
  rpc: "https://rpc.mainnet.chain.robinhood.com",
  usdg: "0x5fc5360d0400a0fd4f2af552add042d716f1d168",
};

/** Official Robinhood Stock Token contracts on Robinhood Chain mainnet (verified on-chain by public guides). Others are matched by deployer. */
export const STOCKS: { ticker: string; domain: string; company: string; address: string }[] = [
  { ticker: "TSLA", domain: "tesla.com", company: "Tesla", address: "0x322f0929c4625ed5bad873c95208d54e1c003b2d" },
  { ticker: "NVDA", domain: "nvidia.com", company: "NVIDIA", address: "0xd0601ce157db5bdc3162bbac2a2c8af5320d9eec" },
  { ticker: "AAPL", domain: "apple.com", company: "Apple", address: "0xaf3d76f1834a1d425780943c99ea8a608f8a93f9" },
  { ticker: "MSFT", domain: "microsoft.com", company: "Microsoft", address: "0xe93237c50d904957cf27e7b1133b510c669c2e74" },
  { ticker: "AMZN", domain: "amazon.com", company: "Amazon", address: "0x12f190a9f9d7d37a250758b26824b97ce941bf54" },
  { ticker: "GOOGL", domain: "google.com", company: "Alphabet Class A", address: "0x2e0847e8910a9732eb3fb1bb4b70a580adad4fe3" },
  { ticker: "META", domain: "meta.com", company: "Meta Platforms", address: "0xc0d6457c16cc70d6790dd43521c899c87ce02f35" },
  { ticker: "COIN", domain: "coinbase.com", company: "Coinbase", address: "0x6330d8c3178a418788df01a47479c0ce7ccf450b" },
  { ticker: "SPCX", domain: "spacex.com", company: "SpaceX", address: "0x4a0e65a3eccec6dbe60ae065f2e7bb85fae35eea" },
  { ticker: "SPY", domain: "ssga.com", company: "SPDR S&P 500 ETF", address: "0x117cc2133c37b721f49de2a7a74833232b3b4c0c" },
  { ticker: "QQQ", domain: "invesco.com", company: "Invesco QQQ", address: "0xd5f3879160bc7c32ebb4dc785f8a4f505888de68" },
  { ticker: "MSTR", domain: "strategy.com", company: "Strategy", address: "0xec262a75e413fafd0df80480274532c79d42da09" },
  { ticker: "PLTR", domain: "palantir.com", company: "Palantir", address: "0x894e1ec2d74ffe5aef8dc8a9e84686accb964f2a" },
  { ticker: "CRCL", domain: "circle.com", company: "Circle Internet Group", address: "0xdf0992e440dd0be65bd8439b609d6d4366bf1cb5" },
  { ticker: "GME", domain: "gamestop.com", company: "GameStop", address: "0x1b0e319c6a659f002271b69db8a7df2f911c153e" },
  { ticker: "AMC", domain: "amctheatres.com", company: "AMC Entertainment", address: "0x05a3d1cd21d0c88145e82600e62e7e496e0f222b" },
  { ticker: "MU", domain: "micron.com", company: "Micron", address: "0xff080c8ce2e5feadaca0da81314ae59d232d4afd" },
  { ticker: "GLD", domain: "spdrgoldshares.com", company: "SPDR Gold Shares", address: "0xc9a981fee1f9dec688bb123ccdecc63d0debfc4e" },
  { ticker: "HIMS", domain: "hims.com", company: "Hims & Hers", address: "0xccee82fe024c36fa15e1005ede3e9e4787e23d09" },
  { ticker: "SNAP", domain: "snap.com", company: "Snap", address: "0xf6589f11bc40b669e584073f428b05562f568733" },
  { ticker: "GLXY", domain: "galaxy.com", company: "Galaxy Digital", address: "0x2d427692e928fa156ec22acfabafa0447c5805b7" },
];

export type RhRow = {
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
  pools: number;
  dex: string | null;
  pair: string;
  createdAt: number | null;
  stock?: { ticker: string; company: string };
};

export type Grade = "Low" | "Medium" | "High" | "Critical";
export type Signal = { level: "good" | "warn" | "bad" | "info"; title: string; detail: string };
export type AgentStep = { label: string; ok: boolean; detail: string };

export type Research = {
  query: string;
  address: string;
  kind: "stock" | "token";
  official: boolean | null;
  token: { name: string; symbol: string; decimals: number | null; totalSupply: number | null; imageUrl?: string };
  stock?: { ticker: string; company: string };
  market: {
    priceUsd: number | null; change1h: number | null; change24h: number | null; volume24h: number | null;
    liquidity: number | null; fdv: number | null; buys24h: number | null; sells24h: number | null; ageHours: number | null;
    spreadPct: number | null;
    pools: { dex: string; pair: string; quote: string; liquidity: number | null; priceUsd: number | null; volume24h: number | null }[];
  };
  contract: { verified: boolean | null; proxy: boolean | null; creator: string | null; owner: string | null; renounced: boolean | null; holders: number | null; top10Pct: number | null };
  signals: Signal[];
  score: number;
  grade: Grade;
  brief: { label: string; text: string }[];
  briefSource: "ai" | "rules";
  steps: AgentStep[];
  links: { explorer: string; dexscreener: string };
  generatedAt: string;
  /** Stored observations, oldest first (only when a database is configured). */
  history?: HistoryPoint[];
  historyEnabled?: boolean;
};

export type HistoryPoint = { t: number; s: number; l: number | null; h: number | null; p: number | null };

export const findStock = (q: string) => {
  const s = q.trim().replace(/^\$/, "").toUpperCase();
  return STOCKS.find((x) => x.ticker === s || x.address === q.trim().toLowerCase());
};

/** Company logo for a Stock Token (by the issuer's website). Falls back to the Robinhood mark in the UI. */
export const stockLogo = (ticker: string) => {
  const d = STOCKS.find((x) => x.ticker === ticker)?.domain;
  return d ? `https://www.google.com/s2/favicons?domain=${d}&sz=128` : undefined;
};
/** DexScreener's CDN image for a token, used when the pair data carries no logo. */
export const dexLogo = (address: string) => `https://dd.dexscreener.com/ds-data/tokens/${RH.dexscreener}/${address.toLowerCase()}.png`;
export const RH_LOGO = "/robinhood.png";

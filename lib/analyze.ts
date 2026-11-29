import type { Category, Finding, Grade, Holder, Report, Security, Source } from "./types.ts";

/** Everything gathered for one token. Each source may be null when it failed or had no data. */
export type RawScan = {
  address: string;
  chain: string;
  chainId: number;
  explorer: string;
  goplus?: Record<string, any> | null; // GoPlus token_security result for this address
  honeypot?: Record<string, any> | null; // honeypot.is /v2/IsHoneypot response
  explorerToken?: Record<string, any> | null; // Blockscout /tokens/{addr}
  explorerCounters?: Record<string, any> | null; // Blockscout /tokens/{addr}/counters
  explorerAddress?: Record<string, any> | null; // Blockscout /addresses/{addr}
  creationTime?: string | null;
  pairs?: Array<Record<string, any>> | null; // DexScreener pairs on this chain
  now?: Date;
};

const DEAD = new Set(["0x0000000000000000000000000000000000000000", "0x000000000000000000000000000000000000dead"]);
const lower = (s: unknown) => (typeof s === "string" ? s.toLowerCase() : "");
const num = (v: unknown): number | null => {
  if (v === null || v === undefined || v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
};
/** GoPlus flags are "0"/"1" strings; missing or "" means unknown. */
const flag = (v: unknown): boolean | null => (v === "1" || v === 1 || v === true ? true : v === "0" || v === 0 || v === false ? false : null);
const pct = (fraction: unknown) => {
  const n = num(fraction);
  return n === null ? null : n * 100;
};
const any = (...v: (boolean | null)[]) => (v.some((x) => x === true) ? true : v.every((x) => x === null) ? null : false);

export function gradeFor(score: number): Grade {
  if (score >= 70) return "Critical";
  if (score >= 45) return "High";
  if (score >= 20) return "Medium";
  return "Low";
}

export function short(a: string) {
  return a && a.length > 12 ? `${a.slice(0, 6)}…${a.slice(-4)}` : a;
}

/** Shown on the Methodology page. Points are the maximum each rule can add. */
export const RULES: { category: Category; rule: string; points: string }[] = [
  { category: "trading", rule: "Honeypot: a simulated sell fails, or GoPlus flags it", points: "Score set to 100" },
  { category: "trading", rule: "Sell tax ≥ 50% / ≥ 10% / ≥ 5%", points: "+60 / +25 / +10" },
  { category: "trading", rule: "Buy tax ≥ 50% / ≥ 10% / ≥ 5%", points: "+40 / +15 / +5" },
  { category: "trading", rule: "Can't buy, or can't sell the full balance", points: "+30 / +40" },
  { category: "trading", rule: "Owner can change tax or a specific wallet's tax", points: "+15 / +10" },
  { category: "trading", rule: "Trading can be paused, blacklist, trade cooldown", points: "+15 / +15 / +5" },
  { category: "contract", rule: "Source code not verified", points: "+30" },
  { category: "contract", rule: "Upgradeable proxy", points: "+15" },
  { category: "contract", rule: "Owner can edit balances, self-destruct, external calls", points: "+40 / +30 / +10" },
  { category: "contract", rule: "Mint function (reduced if ownership is renounced)", points: "+20" },
  { category: "ownership", rule: "Hidden owner, ownership can be taken back", points: "+25 / +25" },
  { category: "ownership", rule: "Owner still active (not renounced)", points: "+5" },
  { category: "liquidity", rule: "Liquidity under $5k / under $25k", points: "+15 / +5" },
  { category: "liquidity", rule: "Less than 50% / 90% of LP locked or burned", points: "+20 / +8" },
  { category: "holders", rule: "Top 10 wallets hold over 50% / 30%", points: "+20 / +10" },
  { category: "holders", rule: "Creator holds over 10% / 3%", points: "+10 / +5" },
  { category: "holders", rule: "Fewer than 100 holders", points: "+5" },
  { category: "market", rule: "Pair younger than 1 hour / 24 hours", points: "+15 / +8" },
  { category: "data", rule: "Airdrop scam or impersonation flagged by GoPlus", points: "+50" },
  { category: "data", rule: "Deployer previously launched honeypots", points: "+30" },
];

export function analyze(raw: RawScan): Report {
  const now = raw.now ?? new Date();
  const addr = lower(raw.address);
  const g = raw.goplus ?? null;
  const hp = raw.honeypot ?? null;
  const bt = raw.explorerToken ?? null;
  const ba = raw.explorerAddress ?? null;

  // ---------- pairs ----------
  const pairs = (raw.pairs ?? []).filter((p) => lower(p.baseToken?.address) === addr || lower(p.quoteToken?.address) === addr);
  pairs.sort((a, b) => (num(b.liquidity?.usd) ?? 0) - (num(a.liquidity?.usd) ?? 0));
  const best = pairs[0];
  const liquidityUsd = raw.pairs == null ? num(hp?.pair?.liquidity) : pairs.reduce((s, p) => s + (num(p.liquidity?.usd) ?? 0), 0);
  const pairCreated = num(best?.pairCreatedAt);
  const pairAgeHours = pairCreated ? Math.max(0, (now.getTime() - pairCreated) / 3.6e6) : null;

  // ---------- token ----------
  const name = String(g?.token_name || hp?.token?.name || bt?.name || best?.baseToken?.name || "Unknown token");
  const symbol = String(g?.token_symbol || hp?.token?.symbol || bt?.symbol || best?.baseToken?.symbol || "???");
  const decimals = num(hp?.token?.decimals) ?? num(bt?.decimals);
  const totalSupply = num(g?.total_supply) ?? (bt?.total_supply && decimals !== null ? Number(bt.total_supply) / 10 ** decimals : null);
  const imageUrl: string | undefined =
    [best?.info?.imageUrl, bt?.icon_url].find((u) => typeof u === "string" && u.startsWith("https://")) ?? undefined;

  // ---------- security ----------
  const sim = hp?.simulationResult ?? null;
  const simulated = !!hp?.simulationSuccess && !!sim;
  const hpIs = typeof hp?.honeypotResult?.isHoneypot === "boolean" ? (hp.honeypotResult.isHoneypot as boolean) : null;
  const gpHoney = flag(g?.is_honeypot);
  const taxOf = (simV: unknown, gpV: unknown) => (simulated && num(simV) !== null ? num(simV) : pct(gpV));
  const s: Security = {
    honeypot: any(hpIs, gpHoney),
    honeypotReason: hp?.honeypotResult?.honeypotReason || undefined,
    simulated,
    buyTax: taxOf(sim?.buyTax, g?.buy_tax),
    sellTax: taxOf(sim?.sellTax, g?.sell_tax),
    transferTax: simulated ? num(sim?.transferTax) : pct(g?.transfer_tax),
    openSource: flag(g?.is_open_source) ?? (typeof hp?.contractCode?.openSource === "boolean" ? hp.contractCode.openSource : null) ?? (typeof ba?.is_verified === "boolean" ? ba.is_verified : null),
    proxy: any(flag(g?.is_proxy), typeof hp?.contractCode?.isProxy === "boolean" ? hp.contractCode.isProxy : null),
    mintable: flag(g?.is_mintable),
    hiddenOwner: flag(g?.hidden_owner),
    takeBackOwnership: flag(g?.can_take_back_ownership),
    ownerChangeBalance: flag(g?.owner_change_balance),
    selfdestruct: flag(g?.selfdestruct),
    externalCall: flag(g?.external_call),
    blacklist: flag(g?.is_blacklisted),
    whitelist: flag(g?.is_whitelisted),
    pausable: flag(g?.transfer_pausable),
    cooldown: flag(g?.trading_cooldown),
    slippageModifiable: flag(g?.slippage_modifiable),
    antiWhale: flag(g?.anti_whale_modifiable),
    cannotBuy: flag(g?.cannot_buy),
    cannotSellAll: flag(g?.cannot_sell_all),
    airdropScam: flag(g?.is_airdrop_scam),
    trusted: flag(g?.trust_list),
  };
  const personalSlippage = flag(g?.personal_slippage_modifiable);
  const fake = g?.fake_token && flag(g.fake_token.value) === true;

  // ---------- ownership ----------
  const ownerAddr = lower(g?.owner_address) || null;
  const renounced = g ? (!ownerAddr || DEAD.has(ownerAddr)) : null;
  const ownerActive = renounced === false;
  const creatorAddr = lower(g?.creator_address || ba?.creator_address_hash) || null;

  // ---------- holders ----------
  const holders: Holder[] = (Array.isArray(g?.holders) ? g.holders : []).slice(0, 10).map((h: any) => {
    const a = lower(h.address);
    const isContract = flag(h.is_contract) === true;
    const locked = flag(h.is_locked) === true;
    let tag: Holder["tag"];
    if (DEAD.has(a)) tag = "burn";
    else if (locked) tag = "locked";
    else if (a && a === creatorAddr) tag = "creator";
    else if (a && a === ownerAddr) tag = "owner";
    else if (isContract && /pool|pair|uniswap|aerodrome|pancake|sushi|lp|v3|v4/i.test(String(h.tag ?? ""))) tag = "pool";
    else if (isContract) tag = "contract";
    return { address: a, label: h.tag || undefined, tag, isContract, percent: pct(h.percent) ?? 0 };
  });
  const wallets = holders.filter((h) => !h.isContract && h.tag !== "burn" && h.tag !== "locked");
  const top10Percent = holders.length ? wallets.reduce((t, h) => t + h.percent, 0) : null;
  const holderCount = num(g?.holder_count) ?? num(raw.explorerCounters?.token_holders_count) ?? num(bt?.holders_count) ?? num(hp?.token?.totalHolders);
  const creatorPercent = pct(g?.creator_percent);

  // ---------- LP ----------
  const lpHolders = Array.isArray(g?.lp_holders) ? g.lp_holders : null;
  const lockedPercent = lpHolders && lpHolders.length
    ? Math.min(100, lpHolders.reduce((t: number, h: any) => t + (flag(h.is_locked) === true || DEAD.has(lower(h.address)) ? pct(h.percent) ?? 0 : 0), 0))
    : null;

  // ---------- age ----------
  const created = raw.creationTime ? new Date(raw.creationTime) : null;
  const ageHours = created && !isNaN(created.getTime()) ? Math.max(0, (now.getTime() - created.getTime()) / 3.6e6) : pairAgeHours;
  const clanker = addr.endsWith("cccc") || /clanker/i.test(String(g?.creator_address_tag ?? ""));

  // ---------- findings ----------
  const f: Finding[] = [];
  const add = (category: Category, id: string, level: Finding["level"], title: string, detail: string, points = 0) =>
    f.push({ id, category, level, title, detail, points: level === "good" || level === "info" ? 0 : points });
  const t = (n: number) => `${n % 1 ? n.toFixed(1) : n}%`;

  // trading
  if (s.honeypot === true) add("trading", "honeypot", "critical", "Honeypot detected", s.honeypotReason ? `Selling fails: ${s.honeypotReason}` : "A simulated sell failed or the contract blocks selling. You likely can't sell this token.", 100);
  else if (s.honeypot === false && simulated) add("trading", "honeypot", "good", "Not a honeypot", "A simulated buy and sell both went through.");
  else add("trading", "honeypot", "info", "Honeypot not simulated", "The buy/sell simulation didn't run for this token, so sellability wasn't confirmed.");

  if (s.sellTax !== null) {
    if (s.sellTax >= 50) add("trading", "selltax", "critical", `Sell tax ${t(s.sellTax)}`, "Most of what you sell is taken as tax.", 60);
    else if (s.sellTax >= 10) add("trading", "selltax", "bad", `High sell tax ${t(s.sellTax)}`, "A large cut is taken every time you sell.", 25);
    else if (s.sellTax >= 5) add("trading", "selltax", "warn", `Sell tax ${t(s.sellTax)}`, "Noticeable tax on every sell.", 10);
    else add("trading", "selltax", "good", `Sell tax ${t(s.sellTax)}`, "Low sell tax.");
  }
  if (s.buyTax !== null) {
    if (s.buyTax >= 50) add("trading", "buytax", "critical", `Buy tax ${t(s.buyTax)}`, "Most of what you pay is taken as tax.", 40);
    else if (s.buyTax >= 10) add("trading", "buytax", "bad", `High buy tax ${t(s.buyTax)}`, "A large cut is taken every time you buy.", 15);
    else if (s.buyTax >= 5) add("trading", "buytax", "warn", `Buy tax ${t(s.buyTax)}`, "Noticeable tax on every buy.", 5);
    else add("trading", "buytax", "good", `Buy tax ${t(s.buyTax)}`, "Low buy tax.");
  }
  if (s.cannotSellAll) add("trading", "sellall", "bad", "Can't sell full balance", "The contract stops holders from selling everything at once.", 40);
  if (s.cannotBuy) add("trading", "cannotbuy", "bad", "Buying is blocked", "The token can't currently be bought by normal wallets.", 30);
  if (s.slippageModifiable) add("trading", "taxmod", ownerActive ? "bad" : "warn", "Tax can be changed", "The owner can raise buy or sell tax after you buy.", ownerActive ? 15 : 5);
  if (personalSlippage) add("trading", "personaltax", "bad", "Per-wallet tax", "The owner can set a different tax for specific wallets.", 10);
  if (s.pausable) add("trading", "pause", ownerActive ? "bad" : "warn", "Trading can be paused", "Transfers can be switched off by the owner.", ownerActive ? 15 : 5);
  if (s.blacklist) add("trading", "blacklist", ownerActive ? "bad" : "warn", "Blacklist function", "Specific wallets can be blocked from trading.", ownerActive ? 15 : 5);
  if (s.cooldown) add("trading", "cooldown", "warn", "Trade cooldown", "Wallets must wait between trades.", 5);
  if (s.antiWhale) add("trading", "antiwhale", "warn", "Max wallet / tx can be changed", "The owner can change transaction or wallet limits.", 3);

  // contract
  if (s.openSource === true) add("contract", "source", "good", "Source code verified", "The contract code is public and can be checked.");
  else if (s.openSource === false) add("contract", "source", "bad", "Source code not verified", "The code is hidden, so its rules can't be checked.", 30);
  if (s.proxy) add("contract", "proxy", "bad", "Upgradeable proxy", "The token's logic can be replaced later.", 15);
  if (s.ownerChangeBalance) add("contract", "balance", "critical", "Owner can edit balances", "The owner can change anyone's token balance.", 40);
  if (s.selfdestruct) add("contract", "selfdestruct", "bad", "Self-destruct", "The contract can be destroyed.", 30);
  if (s.externalCall) add("contract", "external", "warn", "External calls", "The contract calls other contracts in ways that can change its behaviour.", 10);
  if (s.mintable) add("contract", "mint", ownerActive ? "bad" : "warn", "Mint function", ownerActive ? "New tokens can be created, diluting holders." : "A mint function exists, but ownership is renounced.", ownerActive ? 20 : 5);
  if (g && !s.mintable && !s.ownerChangeBalance && !s.selfdestruct && !s.proxy && s.openSource) add("contract", "clean", "good", "No dangerous contract functions", "No mint, balance-edit, self-destruct or proxy found.");

  // ownership
  if (s.hiddenOwner) add("ownership", "hidden", "bad", "Hidden owner", "Someone keeps owner powers without showing as owner.", 25);
  if (s.takeBackOwnership) add("ownership", "takeback", "bad", "Ownership can be taken back", "Renouncing can be reversed.", 25);
  if (renounced === true) add("ownership", "owner", "good", "Ownership renounced", "No admin wallet controls the contract.");
  else if (ownerActive) add("ownership", "owner", "warn", "Owner is active", `Owner ${short(ownerAddr!)} can use any admin functions.`, 5);

  // liquidity
  if (liquidityUsd !== null) {
    if (liquidityUsd < 5_000) add("liquidity", "liq", "bad", liquidityUsd === 0 ? "No liquidity found" : "Very low liquidity", `About ${usd(liquidityUsd)} in pools. Selling even small amounts will move the price hard.`, 15);
    else if (liquidityUsd < 25_000) add("liquidity", "liq", "warn", "Thin liquidity", `About ${usd(liquidityUsd)} in pools.`, 5);
    else add("liquidity", "liq", "good", "Healthy liquidity", `About ${usd(liquidityUsd)} in pools.`);
  } else add("liquidity", "liq", "info", "Liquidity not measured", "No DEX data came back for this token.");
  if (lockedPercent !== null && (liquidityUsd ?? 1) > 0) {
    if (lockedPercent < 50) add("liquidity", "lplock", "bad", `Only ${t(Math.round(lockedPercent))} of LP locked`, "Most liquidity could be pulled at any time.", 20);
    else if (lockedPercent < 90) add("liquidity", "lplock", "warn", `${t(Math.round(lockedPercent))} of LP locked`, "Part of the liquidity could still be pulled.", 8);
    else add("liquidity", "lplock", "good", `${t(Math.round(lockedPercent))} of LP locked or burned`, "Liquidity can't easily be pulled.");
  } else if (clanker) add("liquidity", "lplock", "info", "Clanker launch", "Clanker locks launch liquidity in its own locker, which LP scans don't always show.");

  // holders
  if (top10Percent !== null) {
    if (top10Percent > 50) add("holders", "top10", "bad", "Highly concentrated", `Top 10 wallets hold ${t(+top10Percent.toFixed(1))} (pools, locks and burns excluded).`, 20);
    else if (top10Percent > 30) add("holders", "top10", "warn", "Concentrated holdings", `Top 10 wallets hold ${t(+top10Percent.toFixed(1))}.`, 10);
    else add("holders", "top10", "good", "Well distributed", `Top 10 wallets hold ${t(+top10Percent.toFixed(1))}.`);
  }
  if (creatorPercent !== null) {
    if (creatorPercent > 10) add("holders", "creator", "bad", "Creator holds a big bag", `The deployer holds ${t(+creatorPercent.toFixed(1))}.`, 10);
    else if (creatorPercent > 3) add("holders", "creator", "warn", "Creator still holds tokens", `The deployer holds ${t(+creatorPercent.toFixed(1))}.`, 5);
  }
  if (holderCount !== null && holderCount < 100) add("holders", "count", "warn", "Few holders", `Only ${holderCount} holders.`, 5);

  // market
  const age = pairAgeHours ?? ageHours;
  if (age !== null && age < 1) add("market", "age", "bad", "Launched under an hour ago", "Brand-new tokens carry the most risk.", 15);
  else if (age !== null && age < 24) add("market", "age", "warn", "Launched today", `Trading for about ${Math.round(age)} hours.`, 8);

  // data / reputation
  if (s.airdropScam) add("data", "airdrop", "critical", "Airdrop scam", "GoPlus flags this as an airdrop scam token.", 50);
  if (fake) add("data", "fake", "critical", "Impersonation", "GoPlus flags this as a fake version of another token.", 50);
  if (s.trusted) add("data", "trusted", "good", "On GoPlus trust list", "Listed as a known, established token.");
  if (flag(g?.honeypot_with_same_creator)) add("data", "samecreator", "bad", "Deployer made honeypots before", "GoPlus links this token's creator to earlier honeypot tokens.", 30);

  // ---------- score ----------
  let score = Math.min(100, f.reduce((x, y) => x + y.points, 0));
  if (s.honeypot === true || fake || s.airdropScam) score = 100;
  if (s.trusted && s.honeypot !== true) score = Math.min(score, 15);

  const sources: Source[] = [
    { name: "GoPlus security", ok: !!g },
    { name: "Honeypot.is simulation", ok: simulated, note: hp && !simulated ? "no pair to simulate" : undefined },
    { name: "Base explorer", ok: !!(bt || ba) },
    { name: "DexScreener market data", ok: raw.pairs != null && pairs.length > 0 },
  ];
  const okCount = sources.filter((x) => x.ok).length;
  if (okCount <= 2) add("data", "coverage", "warn", "Partial scan", `Only ${okCount} of 4 data sources responded. Treat this score with extra caution.`, 0);

  const links: { label: string; url: string }[] = [];
  if (best?.url) links.push({ label: "DexScreener", url: best.url });
  for (const w of best?.info?.websites ?? []) if (typeof w?.url === "string" && w.url.startsWith("https://")) links.push({ label: w.label || "Website", url: w.url });
  for (const so of best?.info?.socials ?? []) if (typeof so?.url === "string" && so.url.startsWith("https://")) links.push({ label: so.type ? so.type[0].toUpperCase() + so.type.slice(1) : "Social", url: so.url });

  const order = { critical: 0, bad: 1, warn: 2, info: 3, good: 4 } as const;
  return {
    address: addr,
    chain: raw.chain,
    chainId: raw.chainId,
    explorer: raw.explorer,
    scannedAt: now.toISOString(),
    token: { name, symbol, decimals, totalSupply, imageUrl },
    owner: { address: ownerAddr, renounced },
    creator: { address: creatorAddr, percent: creatorPercent, createdAt: raw.creationTime ?? null },
    security: s,
    liquidity: {
      usd: liquidityUsd,
      lockedPercent,
      lpHolders: num(g?.lp_holder_count),
      dex: best?.dexId ?? hp?.pair?.pair?.name ?? null,
      pair: best?.pairAddress ?? hp?.pair?.pair?.address ?? null,
      pairAgeHours,
    },
    market: {
      priceUsd: num(best?.priceUsd),
      change24h: num(best?.priceChange?.h24),
      volume24h: num(best?.volume?.h24),
      fdv: num(best?.fdv),
      marketCap: num(best?.marketCap),
      buys24h: num(best?.txns?.h24?.buys),
      sells24h: num(best?.txns?.h24?.sells),
      links: links.slice(0, 6),
    },
    stats: { holders: holderCount, top10Percent, ageHours: age, clanker },
    holders,
    findings: f.sort((a, b) => order[a.level] - order[b.level] || b.points - a.points),
    score,
    grade: gradeFor(score),
    sources,
    confidence: okCount >= 4 ? "High" : okCount === 3 ? "Medium" : "Low",
  };
}

/** Cheap verdict for list views from a GoPlus result alone. */
export function quickGrade(g: Record<string, any> | null | undefined) {
  if (!g) return null;
  const buyTax = pct(g.buy_tax);
  const sellTax = pct(g.sell_tax);
  if (flag(g.is_honeypot) || flag(g.cannot_sell_all) || (sellTax ?? 0) >= 50) return { grade: "Honeypot" as const, buyTax, sellTax };
  let pts = 0;
  if (flag(g.is_open_source) === false) pts += 30;
  if (flag(g.owner_change_balance)) pts += 40;
  if (flag(g.hidden_owner)) pts += 25;
  if (flag(g.is_proxy)) pts += 15;
  if ((sellTax ?? 0) >= 10) pts += 25;
  else if ((sellTax ?? 0) >= 5) pts += 10;
  const active = !!g.owner_address && !DEAD.has(lower(g.owner_address));
  if (active && flag(g.is_mintable)) pts += 20;
  if (active && flag(g.transfer_pausable)) pts += 15;
  if (active && flag(g.slippage_modifiable)) pts += 15;
  return { grade: gradeFor(Math.min(100, pts)), buyTax, sellTax };
}

export function usd(n: number | null | undefined): string {
  if (n === null || n === undefined) return "–";
  if (n >= 1e9) return `$${(n / 1e9).toFixed(2)}B`;
  if (n >= 1e6) return `$${(n / 1e6).toFixed(2)}M`;
  if (n >= 1e3) return `$${(n / 1e3).toFixed(1)}K`;
  if (n >= 1) return `$${n.toFixed(2)}`;
  if (n === 0) return "$0";
  return `$${n.toPrecision(3)}`;
}

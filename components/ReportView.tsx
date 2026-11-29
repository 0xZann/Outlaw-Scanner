"use client";

import { useEffect, useMemo, useState } from "react";
import type { Category, Finding, Report } from "@/lib/types.ts";
import { usd } from "@/lib/analyze.ts";
import { isWatched, toggleWatch, verdict as getVerdict, type Verdict } from "@/lib/client.ts";
import PriceChart from "./PriceChart";
import DeployerHistory from "./DeployerHistory";
import Logo from "./Logo";
import { Change, GRADE_COLOR, GradeBadge, TokenAvatar, price, short } from "./ui";

const GRADE_LINE: Record<Report["grade"], string> = {
  Low: "No major red flags found.",
  Medium: "Some risks worth knowing before you buy.",
  High: "Several serious risks found.",
  Critical: "Dangerous. Serious red flags found.",
};
const CATS: { key: Category | "all"; label: string }[] = [
  { key: "all", label: "All" },
  { key: "trading", label: "Trading" },
  { key: "contract", label: "Contract" },
  { key: "ownership", label: "Ownership" },
  { key: "liquidity", label: "Liquidity" },
  { key: "holders", label: "Holders" },
  { key: "market", label: "Market" },
  { key: "data", label: "Data" },
];
const ICON: Record<Finding["level"], string> = { critical: "!", bad: "!", warn: "!", info: "i", good: "✓" };

function useCountUp(target: number, ms = 1200) {
  const [v, setV] = useState(0);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { setV(target); return; }
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / ms);
      setV(target * (1 - Math.pow(1 - t, 3)));
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, ms]);
  return v;
}

function Gauge({ score, grade }: { score: number; grade: Report["grade"] }) {
  const r = 80, cx = 100, cy = 100;
  const shown = useCountUp(score);
  const angle = Math.PI * (1 - shown / 100);
  const x = cx + r * Math.cos(angle), y = cy - r * Math.sin(angle);
  const arc = `M${cx - r} ${cy} A${r} ${r} 0 0 1 ${cx + r} ${cy}`;
  return (
    <div className="gauge">
      <svg viewBox="0 0 200 116" role="img" aria-label={`Risk score ${score} of 100, ${grade}`}>
        <defs>
          <linearGradient id="gauge-track" x1="0" x2="1">
            <stop offset="0" stopColor="#22c55e" /><stop offset=".45" stopColor="#eab308" /><stop offset=".7" stopColor="#f97316" /><stop offset="1" stopColor="#ef4444" />
          </linearGradient>
        </defs>
        <path d={arc} fill="none" stroke="url(#gauge-track)" strokeWidth="14" strokeLinecap="round" opacity=".16" />
        <path d={arc} fill="none" stroke="url(#gauge-track)" strokeWidth="14" strokeLinecap="round" pathLength={100} strokeDasharray={`${Math.max(0.01, shown)} 100`} />
        <circle cx={x} cy={y} r="10" fill="var(--panel)" stroke={GRADE_COLOR[grade]} strokeWidth="5" />
      </svg>
      <div className="gauge-num"><b style={{ color: GRADE_COLOR[grade] }}>{Math.round(shown)}</b><span>risk score</span></div>
    </div>
  );
}

function Fact({ label, value, tone }: { label: string; value: React.ReactNode; tone?: "good" | "warn" | "bad" | "mute" }) {
  return <div className={`fact panel ${tone ?? ""}`}><span>{label}</span><b>{value}</b></div>;
}

export default function ReportView({ report: r, onRescan }: { report: Report; onRescan: () => void }) {
  const [verdict, setVerdict] = useState<Verdict>();
  const [tab, setTab] = useState<Category | "all">("all");
  const [copied, setCopied] = useState<"addr" | "link" | null>(null);
  const [watched, setWatched] = useState(false);
  useEffect(() => setWatched(isWatched(r.address)), [r.address]);

  useEffect(() => {
    let live = true;
    setVerdict(undefined);
    getVerdict(r).then((v) => live && setVerdict(v));
    return () => { live = false; };
  }, [r]);

  async function copy(text: string, what: "addr" | "link") {
    try { await navigator.clipboard.writeText(text); setCopied(what); setTimeout(() => setCopied(null), 1500); } catch { /* ignore */ }
  }

  const counts = useMemo(() => {
    const c: Record<string, number> = { critical: 0, bad: 0, warn: 0, good: 0, info: 0 };
    r.findings.forEach((f) => c[f.level]++);
    return c;
  }, [r]);
  const shownFindings = tab === "all" ? r.findings : r.findings.filter((f) => f.category === tab);
  const catCount = (k: Category | "all") => (k === "all" ? r.findings.length : r.findings.filter((f) => f.category === k).length);
  const s = r.security;
  const yn = (v: boolean | null, yes: string, no: string) => (v === null ? "Unknown" : v ? yes : no);
  const taxTone = (t: number | null) => (t === null ? "mute" : t >= 10 ? "bad" : t >= 5 ? "warn" : "good");
  const maxPct = Math.max(1, ...r.holders.map((h) => h.percent));
  const total = (r.market.buys24h ?? 0) + (r.market.sells24h ?? 0);

  return (
    <article className="report" aria-label={`Scan report for ${r.token.symbol}`}>
      {r.sample && <p className="sample-flag rise">Sample report with made-up data. Real scans run on the full site.</p>}
      {s.honeypot === true && (
        <div className="hp-banner rise" role="alert">
          <b>Honeypot detected</b>
          <span>{s.honeypotReason ? `Selling fails: ${s.honeypotReason}` : "A simulated sell failed. You likely won't be able to sell this token."}</span>
        </div>
      )}

      <header className="r-head panel rise">
        <div className="r-id">
          <TokenAvatar src={r.token.imageUrl} symbol={r.token.symbol} address={r.address} size={64} />
          <div>
            <h1>{r.token.name} <span>${r.token.symbol}</span></h1>
            <div className="r-addr">
              <code>{short(r.address)}</code>
              <button type="button" onClick={() => copy(r.address, "addr")}>{copied === "addr" ? "Copied" : "Copy"}</button>
              <a href={`${r.explorer}/token/${r.address}`} target="_blank" rel="noreferrer">BaseScan ↗</a>
              {r.market.links.map((l) => <a key={l.url} href={l.url} target="_blank" rel="noreferrer">{l.label} ↗</a>)}
            </div>
            <div className="r-chips">
              <GradeBadge grade={r.grade} />
              <span className="chip">Confidence: {r.confidence}</span>
              {r.stats.clanker && <span className="chip">Clanker launch</span>}
              <span className="chip">{r.chain}</span>
            </div>
          </div>
        </div>
        <Gauge score={r.score} grade={r.grade} />
        <div className="r-sum">
          <p className="r-line">{GRADE_LINE[r.grade]}</p>
          <p className="muted small">{counts.critical + counts.bad} red flags · {counts.warn} warnings · {counts.good} passed</p>
          <div className="r-actions">
            <button type="button" className={watched ? "watching" : ""} onClick={() => setWatched(toggleWatch(r))}>{watched ? "★ Watching" : "☆ Watch"}</button>
            <button type="button" onClick={onRescan}>Rescan</button>
            <button type="button" onClick={() => copy(location.href, "link")}>{copied === "link" ? "Link copied" : "Share report"}</button>
          </div>
        </div>
      </header>

      <section className="verdict panel rise" style={{ animationDelay: "120ms" }} aria-live="polite">
        <div className="v-who"><span className="v-mask" aria-hidden><Logo size={24} tone="dark" /></span><b>Outlaw&apos;s verdict</b><span className="muted small">{verdict?.source === "rules" ? "Automatic summary" : "AI summary of this report"}</span></div>
        {verdict ? <p className="type-in">{verdict.text}</p> : <p className="muted shimmer">Reading the fine print…</p>}
      </section>

      <PriceChart pair={r.liquidity.pair} />

      <section className="facts">
        {[
          <Fact key="hp" label="Honeypot" value={yn(s.honeypot, "Yes", s.simulated ? "No (simulated)" : "No")} tone={s.honeypot === true ? "bad" : s.honeypot === false ? "good" : "mute"} />,
          <Fact key="bt" label="Buy tax" value={s.buyTax === null ? "Unknown" : `${+s.buyTax.toFixed(2)}%`} tone={taxTone(s.buyTax)} />,
          <Fact key="st" label="Sell tax" value={s.sellTax === null ? "Unknown" : `${+s.sellTax.toFixed(2)}%`} tone={taxTone(s.sellTax)} />,
          <Fact key="ow" label="Ownership" value={r.owner.renounced === null ? "Unknown" : r.owner.renounced ? "Renounced" : "Active owner"} tone={r.owner.renounced === null ? "mute" : r.owner.renounced ? "good" : "warn"} />,
          <Fact key="lq" label="Liquidity" value={usd(r.liquidity.usd)} tone={r.liquidity.usd === null ? "mute" : r.liquidity.usd < 5000 ? "bad" : r.liquidity.usd < 25000 ? "warn" : "good"} />,
          <Fact key="lp" label="LP locked" value={r.liquidity.lockedPercent === null ? (r.stats.clanker ? "Clanker locker" : "Unknown") : `${Math.round(r.liquidity.lockedPercent)}%`} tone={r.liquidity.lockedPercent === null ? "mute" : r.liquidity.lockedPercent >= 90 ? "good" : r.liquidity.lockedPercent >= 50 ? "warn" : "bad"} />,
          <Fact key="hd" label="Holders" value={r.stats.holders === null ? "–" : r.stats.holders.toLocaleString("en-US")} />,
          <Fact key="tt" label="Top 10 wallets" value={r.stats.top10Percent === null ? "–" : `${r.stats.top10Percent.toFixed(1)}%`} tone={r.stats.top10Percent === null ? "mute" : r.stats.top10Percent > 50 ? "bad" : r.stats.top10Percent > 30 ? "warn" : "good"} />,
        ].map((el, i) => <div key={i} className="rise" style={{ animationDelay: `${220 + i * 45}ms` }}>{el}</div>)}
      </section>

      <section className="market panel rise" style={{ animationDelay: "560ms" }}>
        <div><span>Price</span><b className="mono">{price(r.market.priceUsd)}</b></div>
        <div><span>24h</span><b><Change v={r.market.change24h} /></b></div>
        <div><span>Volume 24h</span><b className="mono">{usd(r.market.volume24h)}</b></div>
        <div><span>Market cap</span><b className="mono">{usd(r.market.marketCap ?? r.market.fdv)}</b></div>
        <div><span>Pair age</span><b className="mono">{r.liquidity.pairAgeHours === null ? "–" : r.liquidity.pairAgeHours < 48 ? `${Math.round(r.liquidity.pairAgeHours)}h` : `${Math.round(r.liquidity.pairAgeHours / 24)}d`}</b></div>
        <div className="mk-tx"><span>Buys / sells 24h</span>
          <div className="txbar big"><i style={{ width: `${total ? ((r.market.buys24h ?? 0) / total) * 100 : 50}%` }} /></div>
          <small className="mono">{(r.market.buys24h ?? 0).toLocaleString("en-US")} / {(r.market.sells24h ?? 0).toLocaleString("en-US")}</small>
        </div>
      </section>

      <div className="r-grid">
        <section className="panel findings rise" style={{ animationDelay: "640ms" }}>
          <div className="f-head">
            <h2>Security checks</h2>
            <div className="tabs" role="tablist">
              {CATS.filter((c) => catCount(c.key) > 0).map((c) => (
                <button key={c.key} type="button" role="tab" aria-selected={tab === c.key} className={tab === c.key ? "on" : ""} onClick={() => setTab(c.key)}>
                  {c.label}<em>{catCount(c.key)}</em>
                </button>
              ))}
            </div>
          </div>
          <ul>
            {shownFindings.map((f, i) => (
              <li key={f.id} className={`${f.level} rise`} style={{ animationDelay: `${tab === "all" ? 700 + i * 50 : i * 40}ms` }}>
                <span className="dot" aria-hidden>{ICON[f.level]}</span>
                <div><b>{f.title}</b><p>{f.detail}</p></div>
                {f.points > 0 && <em>+{f.points}</em>}
              </li>
            ))}
          </ul>
        </section>

        <aside className="side">
          <section className="panel holders rise" style={{ animationDelay: "700ms" }}>
            <h2>Top holders</h2>
            {r.holders.length === 0 ? <p className="muted small">Holder data unavailable.</p> : (
              <ol>
                {r.holders.map((h, i) => (
                  <li key={h.address + i}>
                    <div className="h-row">
                      <a href={`${r.explorer}/address/${h.address}`} target="_blank" rel="noreferrer"><code>{h.label ? h.label.slice(0, 24) : short(h.address)}</code></a>
                      {h.tag && <span className={`tag ${h.tag}`}>{h.tag}</span>}
                      <b className="mono">{h.percent.toFixed(2)}%</b>
                    </div>
                    <div className="h-bar"><i className={h.tag ?? ""} style={{ width: `${(h.percent / maxPct) * 100}%`, animationDelay: `${800 + i * 60}ms` }} /></div>
                  </li>
                ))}
              </ol>
            )}
          </section>

          <section className="panel details rise" style={{ animationDelay: "760ms" }}>
            <h2>Contract</h2>
            <dl>
              <div><dt>Owner</dt><dd>{r.owner.renounced ? "Renounced" : r.owner.address ? <a href={`${r.explorer}/address/${r.owner.address}`} target="_blank" rel="noreferrer">{short(r.owner.address)}</a> : "Unknown"}</dd></div>
              <div><dt>Creator</dt><dd>{r.creator.address ? <a href={`${r.explorer}/address/${r.creator.address}`} target="_blank" rel="noreferrer">{short(r.creator.address)}</a> : "Unknown"}</dd></div>
              <div><dt>Source verified</dt><dd>{yn(s.openSource, "Yes", "No")}</dd></div>
              <div><dt>Proxy</dt><dd>{yn(s.proxy, "Yes", "No")}</dd></div>
              <div><dt>Mintable</dt><dd>{yn(s.mintable, "Yes", "No")}</dd></div>
              <div><dt>Blacklist</dt><dd>{yn(s.blacklist, "Yes", "No")}</dd></div>
              <div><dt>Pausable</dt><dd>{yn(s.pausable, "Yes", "No")}</dd></div>
              <div><dt>DEX</dt><dd>{r.liquidity.dex ?? "–"}</dd></div>
            </dl>
          </section>

          <DeployerHistory creator={r.creator.address} current={r.address} />

          <section className="panel sources rise" style={{ animationDelay: "820ms" }}>
            <h2>Data sources</h2>
            <ul>
              {r.sources.map((x) => <li key={x.name} className={x.ok ? "ok" : "no"}><i />{x.name}{x.note ? <small> ({x.note})</small> : null}</li>)}
            </ul>
          </section>
        </aside>
      </div>

      <p className="disclaimer">Automated scan of public data on {r.chain} at {new Date(r.scannedAt).toLocaleString()}. Checks can miss new tricks and data sources can be wrong or delayed. Not financial advice.</p>
    </article>
  );
}

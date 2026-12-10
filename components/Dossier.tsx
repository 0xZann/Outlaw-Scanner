"use client";

import { useEffect, useState } from "react";
import PriceChart from "./PriceChart";
import ScoreHistory from "./ScoreHistory";
import { usd } from "./RhTable";
import { Change, GRADE_COLOR, price, short, TokenAvatar } from "./ui";
import { isWatched, toggleWatch } from "@/lib/client.ts";
import { RH_LOGO, type Research } from "@/lib/robinhoodData.ts";

export default function Dossier({ r, onRescan }: { r: Research; onRescan?: () => void }) {
  const [watching, setWatching] = useState(false);
  useEffect(() => setWatching(isWatched(r.address)), [r.address]);
  const top = r.market.pools[0];
  const color = GRADE_COLOR[r.grade];
  const m = r.market;
  const c = r.contract;
  const yes = (b: boolean | null, y: string, n: string) => (b === null ? "Unknown" : b ? y : n);
  return (
    <article className="dossier">
      <header className="d-head panel">
        <TokenAvatar src={r.token.imageUrl} fallback={r.kind === "stock" ? RH_LOGO : undefined} stock={r.kind === "stock"} symbol={r.token.symbol} address={r.address} size={56} />
        <div className="d-id">
          <p className="eyebrow">{r.kind === "stock" ? "Robinhood Stock Token" : r.official === false ? "Impersonation warning" : "Community token"} · Robinhood Chain</p>
          <h2>{r.token.name} <span>${r.token.symbol}</span></h2>
          <p className="mono small muted">{short(r.address)} · <a href={r.links.explorer} target="_blank" rel="noreferrer">Explorer ↗</a> · <a href={r.links.dexscreener} target="_blank" rel="noreferrer">Chart ↗</a></p>
        </div>
        <div className="d-score" style={{ color, borderColor: `${color}55` }}>
          <b>{r.score}</b><span>{r.grade} risk</span>
        </div>
      </header>

      <div className="r-actions">
        <button type="button" className={watching ? "watching" : ""} onClick={() => setWatching(toggleWatch(r))}>{watching ? "★ Watching" : "☆ Watch"}</button>
        {onRescan && <button type="button" onClick={onRescan}>↻ Rescan</button>}
        <button type="button" onClick={() => { try { navigator.clipboard.writeText(location.href); } catch { /* ignore */ } }}>Copy link</button>
        <a href={`https://x.com/intent/tweet?text=${encodeURIComponent(`$${r.stock?.ticker ?? r.token.symbol} on Robinhood Chain: ${r.grade} risk (${r.score}/100) on Outlaw`)}&url=${encodeURIComponent(typeof location === "undefined" ? "" : location.href)}`} target="_blank" rel="noreferrer">Share on X</a>
      </div>

      <div className="d-grid">
        <section className="d-brief panel">
          <div className="v-who"><b>Agent brief</b><span className="muted small">{r.briefSource === "ai" ? "Written by Gemini from the dossier" : "Automatic summary from the dossier"}</span></div>
          <dl>
            {r.brief.map((b) => <div key={b.label}><dt>{b.label}</dt><dd>{b.text}</dd></div>)}
          </dl>
        </section>

        <aside className="d-trace panel">
          <h3>What the agent did</h3>
          <ol>
            {r.steps.map((s) => <li key={s.label} className={s.ok ? "ok" : "miss"}><b>{s.label}</b><span>{s.detail}</span></li>)}
          </ol>
        </aside>
      </div>

      <div className="market panel">
        <div><span>Price</span><b className="mono">{price(m.priceUsd)}</b><small><Change v={m.change24h} /> 24h</small></div>
        <div><span>Liquidity</span><b className="mono">{usd(m.liquidity)}</b><small>{m.pools.length} pool{m.pools.length === 1 ? "" : "s"}</small></div>
        <div><span>Volume 24h</span><b className="mono">{usd(m.volume24h)}</b><small>{m.buys24h ?? "–"} buys · {m.sells24h ?? "–"} sells</small></div>
        <div><span>Pool spread</span><b className="mono">{m.spreadPct === null ? "–" : `${m.spreadPct.toFixed(2)}%`}</b><small>max price gap</small></div>
        <div><span>Holders</span><b className="mono">{c.holders?.toLocaleString("en-US") ?? "–"}</b><small>{c.top10Pct === null ? "top 10 unknown" : `top 10 hold ${c.top10Pct.toFixed(1)}%`}</small></div>
      </div>

      {r.historyEnabled && <ScoreHistory points={r.history ?? []} />}

      {top?.pair && top.pair.startsWith("0x") && top.pair.length === 42 && <PriceChart pair={top.pair} chain="robinhood" />}

      <div className="d-grid">
        <section className="findings panel">
          <h2>Signals</h2>
          <ul>
            {r.signals.map((s) => (
              <li key={s.title} className={s.level === "bad" ? "critical" : s.level}>
                <span className="dot" /><div><b>{s.title}</b><p>{s.detail}</p></div>
              </li>
            ))}
          </ul>
        </section>
        <section className="details panel">
          <h2>Contract</h2>
          <dl>
            <div><dt>Source</dt><dd>{yes(c.verified, "Verified", "Not verified")}</dd></div>
            <div><dt>Upgradeable</dt><dd>{yes(c.proxy, "Yes, proxy", "No")}</dd></div>
            <div><dt>Owner</dt><dd>{c.owner ? (c.renounced ? "Renounced" : short(c.owner)) : "None found"}</dd></div>
            <div><dt>Deployer</dt><dd className="mono">{c.creator ? short(c.creator) : "–"}</dd></div>
            <div><dt>Supply</dt><dd className="mono">{r.token.totalSupply === null ? "–" : r.token.totalSupply.toLocaleString("en-US", { maximumFractionDigits: 2 })}</dd></div>
          </dl>
          {m.pools.length > 0 && (
            <>
              <h2 className="d-sub">Pools</h2>
              <ul className="d-pools">
                {m.pools.map((p) => <li key={p.pair + p.quote}><span>{p.dex} · {r.token.symbol}/{p.quote}</span><b className="mono">{usd(p.liquidity)}</b></li>)}
              </ul>
            </>
          )}
        </section>
      </div>
      <p className="disclaimer">Automated research from public on-chain and DEX data. Not financial advice. Stock Tokens are issued by Robinhood Assets (Jersey) Limited and are not available in every country.</p>
    </article>
  );
}

"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { IS_PREVIEW, MAX_PAGES, pools } from "@/lib/client.ts";
import { usd } from "@/lib/analyze.ts";
import type { TrendingToken } from "@/lib/types.ts";
import { Change, GradeBadge, TokenAvatar, ago, price } from "./ui";

type SortKey = "rank" | "change1h" | "change24h" | "volume24h" | "liquidity" | "fdv" | "createdAt";
const COLS: { key: SortKey; label: string; cls?: string }[] = [
  { key: "change1h", label: "1h" },
  { key: "change24h", label: "24h" },
  { key: "volume24h", label: "Volume" },
  { key: "liquidity", label: "Liquidity" },
  { key: "fdv", label: "FDV" },
  { key: "createdAt", label: "Age" },
];

export default function TokenTable({ kind, limit, compact }: { kind: "trending" | "new"; limit?: number; compact?: boolean }) {
  const [rows, setRows] = useState<TrendingToken[] | null>(null);
  const [err, setErr] = useState<string>();
  const [updated, setUpdated] = useState<number>(0);
  const [now, setNow] = useState(Date.now());
  const [sort, setSort] = useState<{ key: SortKey; dir: 1 | -1 }>({ key: "rank", dir: 1 });
  const [hideRisky, setHideRisky] = useState(false);
  const [minLiq, setMinLiq] = useState(0);
  const [loading, setLoading] = useState(false);
  const [pages, setPages] = useState(1);
  const [more, setMore] = useState(true);

  const fetchPages = useCallback(async (n: number) => {
    const all: TrendingToken[] = [];
    const seen = new Set<string>();
    let last: TrendingToken[] = [];
    for (let p = 1; p <= n; p++) {
      last = await pools(kind, p);
      for (const r of last) if (!seen.has(r.address)) { seen.add(r.address); all.push(r); }
      if (!last.length) break;
    }
    return { all, exhausted: last.length === 0 };
  }, [kind]);

  const load = useCallback(async (n = pages) => {
    setLoading(true);
    try {
      const { all, exhausted } = await fetchPages(n);
      setRows(all); setErr(undefined); setUpdated(Date.now());
      setMore(!exhausted && n < MAX_PAGES);
    }
    catch (e) { setErr((e as Error).message); setRows((r) => r ?? []); }
    finally { setLoading(false); }
  }, [fetchPages, pages]);

  async function loadMore() {
    const next = pages + 1;
    setLoading(true);
    try {
      const add = await pools(kind, next);
      setRows((r) => {
        const seen = new Set((r ?? []).map((x) => x.address));
        return [...(r ?? []), ...add.filter((x) => !seen.has(x.address))];
      });
      setPages(next);
      setMore(add.length > 0 && next < MAX_PAGES);
    } catch (e) { setErr((e as Error).message); }
    finally { setLoading(false); }
  }

  useEffect(() => {
    load();
    const t = setInterval(() => load(), 60_000);
    const c = setInterval(() => setNow(Date.now()), 5_000);
    return () => { clearInterval(t); clearInterval(c); };
  }, [load]);

  const view = useMemo(() => {
    if (!rows) return null;
    let list = rows.map((r, i) => ({ ...r, rank: i + 1 }));
    if (hideRisky) list = list.filter((r) => !r.quick || (r.quick.grade !== "Honeypot" && r.quick.grade !== "Critical" && r.quick.grade !== "High"));
    if (minLiq) list = list.filter((r) => (r.liquidity ?? 0) >= minLiq);
    if (sort.key !== "rank") {
      const k = sort.key;
      const val = (r: (typeof list)[number]) => (k === "createdAt" ? (r.createdAt ? -new Date(r.createdAt).getTime() : -Infinity) : (r[k] as number | null) ?? -Infinity);
      list.sort((a, b) => (val(b) - val(a)) * sort.dir);
    }
    return limit ? list.slice(0, limit) : list;
  }, [rows, sort, hideRisky, minLiq, limit]);

  const toggleSort = (key: SortKey) => setSort((s) => (s.key === key ? { key, dir: s.dir === 1 ? -1 : 1 } : { key, dir: 1 }));

  return (
    <div className="ttable">
      {!compact && (
        <div className="tt-tools">
          <label className="chk"><input type="checkbox" checked={hideRisky} onChange={(e) => setHideRisky(e.target.checked)} /> Hide high-risk and honeypots</label>
          <label className="sel">Min liquidity
            <select value={minLiq} onChange={(e) => setMinLiq(Number(e.target.value))}>
              <option value={0}>Any</option><option value={10000}>$10K</option><option value={50000}>$50K</option><option value={250000}>$250K</option>
            </select>
          </label>
          <span className="tt-upd">
            <i className={loading ? "live spin" : "live"} />
            {updated ? `Updated ${Math.max(0, Math.round((now - updated) / 1000))}s ago` : "Loading…"}
            <button type="button" onClick={() => load()} disabled={loading}>Refresh</button>
          </span>
        </div>
      )}
      {IS_PREVIEW && <p className="sample-flag">Sample data. The live list from GeckoTerminal loads on the full site.</p>}
      {err && <p className="scan-error">{err}</p>}

      <div className="tt-wrap panel">
        <table>
          <thead>
            <tr>
              <th className="c-rank"><button type="button" onClick={() => toggleSort("rank")}>#</button></th>
              <th className="c-tok">Token</th>
              <th className="c-num">Price</th>
              {COLS.map((c) => (
                <th key={c.key} className={`c-num ${compact && (c.key === "fdv" || c.key === "change1h") ? "hide-c" : ""}`}>
                  <button type="button" onClick={() => toggleSort(c.key)} aria-sort={sort.key === c.key ? (sort.dir === 1 ? "descending" : "ascending") : "none"}>
                    {c.label}{sort.key === c.key ? (sort.dir === 1 ? " ↓" : " ↑") : ""}
                  </button>
                </th>
              ))}
              <th className="c-tx">Txns 24h</th>
              <th className="c-risk">Safety</th>
              <th className="c-go"><span className="sr">Scan</span></th>
            </tr>
          </thead>
          <tbody>
            {view === null
              ? Array.from({ length: limit ?? 10 }, (_, i) => <tr key={i} className="skel"><td colSpan={12}><span /></td></tr>)
              : view.length === 0
                ? <tr><td colSpan={12} className="empty-row">No tokens match these filters.</td></tr>
                : view.map((r, i) => {
                    const total = (r.buys24h ?? 0) + (r.sells24h ?? 0);
                    const buyPct = total ? ((r.buys24h ?? 0) / total) * 100 : 50;
                    return (
                      <tr key={r.address} className="row-in" style={{ animationDelay: `${i * 35}ms` }}>
                        <td className="c-rank">{r.rank}</td>
                        <td className="c-tok">
                          <Link href={`/scan/${r.address}`} className="tok">
                            <TokenAvatar src={r.imageUrl} symbol={r.symbol} address={r.address} size={32} />
                            <span><b>{r.symbol}</b><small>{r.name}</small><span className="m-meta mono"><span>{price(r.priceUsd)}</span><Change v={r.change24h} /><span>{usd(r.liquidity)} liq</span><span>{ago(r.createdAt)}</span></span></span>
                          </Link>
                        </td>
                        <td className="c-num mono">{price(r.priceUsd)}</td>
                        <td className={`c-num ${compact ? "hide-c" : ""}`}><Change v={r.change1h} /></td>
                        <td className="c-num"><Change v={r.change24h} /></td>
                        <td className="c-num mono">{usd(r.volume24h)}</td>
                        <td className="c-num mono">{usd(r.liquidity)}</td>
                        <td className={`c-num mono ${compact ? "hide-c" : ""}`}>{usd(r.fdv)}</td>
                        <td className="c-num mono">{ago(r.createdAt)}</td>
                        <td className="c-tx">
                          <div className="txbar" title={`${r.buys24h ?? 0} buys / ${r.sells24h ?? 0} sells`}><i style={{ width: `${buyPct}%` }} /></div>
                          <small className="mono">{(r.buys24h ?? 0).toLocaleString("en-US")}/{(r.sells24h ?? 0).toLocaleString("en-US")}</small>
                        </td>
                        <td className="c-risk">
                          {r.quick ? <GradeBadge grade={r.quick.grade} small /> : <span className="muted small">Not checked</span>}
                          {r.quick && r.quick.sellTax !== null && r.quick.sellTax > 0 && <small className="tax">sell tax {Math.round(r.quick.sellTax)}%</small>}
                        </td>
                        <td className="c-go"><Link href={`/scan/${r.address}`} className="go-btn">Scan</Link></td>
                      </tr>
                    );
                  })}
          </tbody>
        </table>
      </div>
      {!limit && rows && rows.length > 0 && (
        <div className="tt-more">
          {more ? <button type="button" onClick={loadMore} disabled={loading}>{loading ? "Loading…" : "Load more tokens"}</button> : <span className="muted small">Showing {rows.length} tokens{IS_PREVIEW ? " (sample)" : ""}</span>}
        </div>
      )}
      <p className="tt-foot muted small">Pools from GeckoTerminal. Safety is a quick GoPlus check; open a token for the full scan with a live buy/sell simulation.</p>
    </div>
  );
}

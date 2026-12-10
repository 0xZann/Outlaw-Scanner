"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ago, Change, price, TokenAvatar } from "./ui";
import { rhList, scanHref, type ListKind } from "@/lib/client.ts";
import { RH_LOGO, type RhRow } from "@/lib/robinhoodData.ts";

export const usd = (n: number | null) => (n === null ? "–" : n >= 1e9 ? `$${(n / 1e9).toFixed(2)}B` : n >= 1e6 ? `$${(n / 1e6).toFixed(2)}M` : n >= 1e3 ? `$${(n / 1e3).toFixed(1)}K` : `$${n.toFixed(0)}`);

/** Live table of Robinhood Chain tokens. Refreshes every minute; each row opens the agent dossier. */
export default function RhTable({ kind, limit = 50 }: { kind: ListKind; limit?: number }) {
  const router = useRouter();
  const [rows, setRows] = useState<RhRow[] | null>(null);
  const [err, setErr] = useState("");
  const [at, setAt] = useState<number | null>(null);
  const stocks = kind === "stocks";

  useEffect(() => {
    let live = true;
    const load = () => rhList(kind).then((r) => { if (live) { setRows(r); setErr(""); setAt(Date.now()); } }).catch((e) => live && setErr(e instanceof Error ? e.message : "Could not load."));
    setRows(null);
    load();
    const t = setInterval(() => { if (!document.hidden) load(); }, 60_000);
    return () => { live = false; clearInterval(t); };
  }, [kind]);

  if (err && !rows) return <div className="scan-error panel">{err}</div>;
  return (
    <div className="ttable panel">
      <table>
        <thead>
          <tr>
            <th className="c-rank">#</th><th>{stocks ? "Stock" : "Token"}</th><th className="c-num">Price</th><th className="c-num">24h</th>
            <th className="c-num hide-c">Volume</th><th className="c-num">Liquidity</th><th className="c-num hide-c">{stocks ? "Pools" : "Age"}</th><th className="c-go" />
          </tr>
        </thead>
        <tbody>
          {rows === null
            ? Array.from({ length: Math.min(limit, 8) }, (_, i) => <tr key={i} className="skel"><td colSpan={8}><span /></td></tr>)
            : rows.length === 0
              ? <tr><td colSpan={8} className="empty-row">Nothing trading right now.</td></tr>
              : rows.slice(0, limit).map((r, i) => (
                <tr key={r.address} className="clickable" onClick={() => router.push(scanHref(r))}>
                  <td className="c-rank mono">{i + 1}</td>
                  <td className="c-tok">
                    <span className="tok">
                      <TokenAvatar src={r.imageUrl} fallback={r.stock ? RH_LOGO : undefined} stock={!!r.stock} symbol={r.symbol} address={r.address} size={34} />
                      <span><b>{r.stock ? r.stock.ticker : `$${r.symbol}`}</b><small>{r.stock ? r.stock.company : r.name}</small></span>
                    </span>
                  </td>
                  <td className="c-num mono">{price(r.priceUsd)}</td>
                  <td className="c-num"><Change v={r.change24h} /></td>
                  <td className="c-num mono hide-c">{usd(r.volume24h)}</td>
                  <td className="c-num mono">{usd(r.liquidity)}</td>
                  <td className="c-num mono hide-c">{stocks ? r.pools : ago(r.createdAt)}</td>
                  <td className="c-go"><a className="go-btn" href={scanHref(r)} onClick={(e) => { e.preventDefault(); e.stopPropagation(); router.push(scanHref(r)); }}>Scan</a></td>
                </tr>
              ))}
        </tbody>
      </table>
      {at && <p className="tt-foot muted small">Live from DexScreener · updated {ago(at)} ago · refreshes every minute</p>}
    </div>
  );
}

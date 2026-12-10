"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { usd } from "@/components/RhTable";
import { ago, TokenAvatar } from "@/components/ui";
import { usePageTitle } from "@/components/usePageTitle";
import { rhFakes, type FakeRow } from "@/lib/client.ts";

export default function FakesPage() {
  usePageTitle("Fakes caught on Robinhood Chain");
  const router = useRouter();
  const [rows, setRows] = useState<FakeRow[] | null>(null);
  const [counts, setCounts] = useState<{ recent: number; total: number } | null>(null);
  const [err, setErr] = useState("");

  useEffect(() => {
    rhFakes().then((d) => { setRows(d.items); setCounts(d.counts); }).catch((e) => setErr(e instanceof Error ? e.message : "Could not load."));
  }, []);

  const big = counts ? counts.recent : rows?.length ?? null;
  return (
    <div className="wrap page">
      <div className="page-head">
        <p className="eyebrow"><span className="rh-dot red" /> Impostor sweep · Robinhood Chain</p>
        <h1>Fakes <em className="serif-em">caught</em></h1>
        <p className="muted">Tokens that use Robinhood&apos;s Stock Token naming or copy a Stock Token ticker, but were not deployed by Robinhood. Swept every few minutes from every pool on the chain.</p>
      </div>

      <div className="fake-stats">
        <div className="panel"><b className="mono">{big ?? "–"}</b><span>{counts ? "caught in the last 7 days" : "impostors trading right now"}</span></div>
        <div className="panel"><b className="mono">{counts ? counts.total : rows?.filter((r) => r.reason === "name").length ?? "–"}</b><span>{counts ? "caught all time" : "claim to be Robinhood Stock Tokens"}</span></div>
        <div className="panel"><b className="mono">{rows ? usd(rows.reduce((s, r) => s + (r.liquidity ?? 0), 0)) : "–"}</b><span>sitting in their pools</span></div>
      </div>

      {err ? <div className="scan-error panel">{err}</div> : (
        <div className="ttable panel">
          <table>
            <thead><tr><th>Impostor</th><th>Pretends to be</th><th className="c-num">Liquidity</th><th className="c-num hide-c">{counts ? "Caught" : "Age"}</th><th className="c-go" /></tr></thead>
            <tbody>
              {rows === null
                ? Array.from({ length: 5 }, (_, i) => <tr key={i} className="skel"><td colSpan={5}><span /></td></tr>)
                : rows.length === 0
                  ? <tr><td colSpan={5} className="empty-row">No impostors trading right now. The sweep runs again in a few minutes.</td></tr>
                  : rows.map((r) => (
                    <tr key={r.address} className="clickable" onClick={() => router.push(`/scan/${r.address}`)}>
                      <td className="c-tok">
                        <span className="tok">
                          <TokenAvatar src={r.imageUrl} symbol={r.symbol} address={r.address} size={34} />
                          <span><b>${r.symbol}</b><small>{r.name}</small></span>
                        </span>
                      </td>
                      <td><span className={`fake-tag ${r.reason}`}>{r.reason === "name" ? "Fake Stock Token" : "Ticker clone"}</span><small className="muted fake-of">{r.imitates}</small></td>
                      <td className="c-num mono">{usd(r.liquidity)}</td>
                      <td className="c-num mono hide-c">{ago(counts && r.firstSeen ? r.firstSeen : r.createdAt)}</td>
                      <td className="c-go"><Link className="go-btn" href={`/scan/${r.address}`} onClick={(e) => e.stopPropagation()}>Scan</Link></td>
                    </tr>
                  ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="disclaimer">A token listed here is not necessarily a scam by design, but it is not an official Robinhood Stock Token. Ticker clones only share a symbol. Always check the contract address.</p>
    </div>
  );
}

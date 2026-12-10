"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { usePageTitle } from "@/components/usePageTitle";
import { RH_LOGO } from "@/lib/robinhoodData.ts";
import { GradeBadge, TokenAvatar, ago } from "@/components/ui";
import { loadWatch, removeWatch, type Saved } from "@/lib/client.ts";

export default function WatchlistPage() {
  usePageTitle("Watchlist");
  const [list, setList] = useState<Saved[] | null>(null);
  useEffect(() => {
    const sync = () => setList(loadWatch());
    sync();
    window.addEventListener("outlaw:watch", sync);
    return () => window.removeEventListener("outlaw:watch", sync);
  }, []);
  return (
    <div className="wrap page">
      <div className="page-head">
        <h1>Your <em className="serif-em">watchlist</em></h1>
        <p className="muted">Tokens you starred. Saved in this browser only, no account needed. Open one to rescan it with fresh data.</p>
      </div>
      {list === null ? null : list.length === 0 ? (
        <div className="panel error-card"><h1>Nothing here yet</h1><p className="muted">Research a token and tap ☆ Watch to keep an eye on it.</p><div className="r-actions"><Link href="/trending">Browse trending</Link></div></div>
      ) : (
        <ul className="watch">
          {list.map((w) => (
            <li key={w.address} className="panel">
              <Link href={`/scan/${w.key}`} className="tok">
                <TokenAvatar src={w.imageUrl} fallback={w.key !== w.address ? RH_LOGO : undefined} stock={w.key !== w.address} symbol={w.symbol} address={w.address} size={40} />
                <span><b>${w.symbol}</b><small>{w.name}</small></span>
              </Link>
              <GradeBadge grade={w.grade} small />
              <span className="muted small">scanned {ago(w.at)} ago · score {w.score}</span>
              <span className="watch-actions">
                <Link href={`/scan/${w.key}`} className="go-btn">Rescan</Link>
                <button type="button" onClick={() => removeWatch(w.address)} aria-label={`Remove ${w.symbol}`}>Remove</button>
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

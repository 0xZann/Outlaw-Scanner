"use client";

import Link from "next/link";
import RhTable from "@/components/RhTable";
import { usePageTitle } from "@/components/usePageTitle";

export default function Page() {
  usePageTitle("Trending on Robinhood Chain");
  return (
    <div className="wrap page">
      <div className="page-head">
        <p className="eyebrow"><span className="rh-dot" /> Robinhood Chain · 4663</p>
        <h1>Trending on <em className="serif-em">Robinhood Chain</em></h1>
        <p className="muted">Tokens ranked by 24h volume across every DexScreener pool on the chain. Refreshes every minute.</p>
        <div className="seg" role="tablist">
          <Link href="/trending" className="on" role="tab">Trending</Link>
          <Link href="/new" className="" role="tab">New pairs</Link>
          <Link href="/stocks" className="" role="tab">Stock Tokens</Link>
        </div>
      </div>
      <RhTable kind="tokens" />
    </div>
  );
}

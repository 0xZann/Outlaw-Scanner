"use client";

import Link from "next/link";
import RhTable from "@/components/RhTable";
import { usePageTitle } from "@/components/usePageTitle";

export default function Page() {
  usePageTitle("Robinhood Stock Tokens");
  return (
    <div className="wrap page">
      <div className="page-head">
        <p className="eyebrow"><span className="rh-dot" /> Robinhood Chain · 4663</p>
        <h1>Stock <em className="serif-em">Tokens</em></h1>
        <p className="muted">Robinhood's tokenised shares and ETFs, issued by Robinhood Assets (Jersey) Limited, with live on-chain liquidity. Not available in every country.</p>
        <div className="seg" role="tablist">
          <Link href="/trending" className="" role="tab">Trending</Link>
          <Link href="/new" className="" role="tab">New pairs</Link>
          <Link href="/stocks" className="on" role="tab">Stock Tokens</Link>
        </div>
      </div>
      <RhTable kind="stocks" />
    </div>
  );
}

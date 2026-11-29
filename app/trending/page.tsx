"use client";

import Link from "next/link";
import TokenTable from "@/components/TokenTable";
import { usePageTitle } from "@/components/usePageTitle";

export default function Page() {
  usePageTitle("Trending on Base");
  return (
    <div className="wrap page">
      <div className="page-head">
        <h1>Trending on Base</h1>
        <p className="muted">The hottest pools on Base right now, ranked by GeckoTerminal. Refreshes every minute.</p>
        <div className="seg" role="tablist">
          <Link href="/trending" className="on" role="tab" aria-selected={true}>Trending</Link>
          <Link href="/new" className="" role="tab" aria-selected={false}>New pairs</Link>
        </div>
      </div>
      <TokenTable kind="trending" />
    </div>
  );
}

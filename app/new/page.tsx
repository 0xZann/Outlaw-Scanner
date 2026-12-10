"use client";

import Link from "next/link";
import RhTable from "@/components/RhTable";
import { usePageTitle } from "@/components/usePageTitle";

export default function Page() {
  usePageTitle("New pairs on Robinhood Chain");
  return (
    <div className="wrap page">
      <div className="page-head">
        <p className="eyebrow"><span className="rh-dot" /> Robinhood Chain · 4663</p>
        <h1>New <em className="serif-em">pairs</em></h1>
        <p className="muted">The newest pools on Robinhood Chain. Fresh launches carry the most risk, so let the agent check before you trade.</p>
        <div className="seg" role="tablist">
          <Link href="/trending" className="" role="tab">Trending</Link>
          <Link href="/new" className="on" role="tab">New pairs</Link>
          <Link href="/stocks" className="" role="tab">Stock Tokens</Link>
        </div>
      </div>
      <RhTable kind="new" />
    </div>
  );
}

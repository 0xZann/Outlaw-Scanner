"use client";

import Link from "next/link";
import TokenTable from "@/components/TokenTable";
import { usePageTitle } from "@/components/usePageTitle";

export default function Page() {
  usePageTitle("New pairs on Base");
  return (
    <div className="wrap page">
      <div className="page-head">
        <h1>New pairs on Base</h1>
        <p className="muted">The newest pools on Base. Brand-new tokens carry the most risk, so scan before you touch anything.</p>
        <div className="seg" role="tablist">
          <Link href="/trending" className="" role="tab" aria-selected={false}>Trending</Link>
          <Link href="/new" className="on" role="tab" aria-selected={true}>New pairs</Link>
        </div>
      </div>
      <TokenTable kind="new" />
    </div>
  );
}

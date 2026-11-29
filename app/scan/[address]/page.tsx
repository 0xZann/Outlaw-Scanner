"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import ReportView from "@/components/ReportView";
import ScanLoader from "@/components/ScanLoader";
import SearchBar from "@/components/SearchBar";
import { usePageTitle } from "@/components/usePageTitle";
import { isAddress, saveRecent, scan } from "@/lib/client.ts";
import type { Report } from "@/lib/types.ts";

export default function ScanPage() {
  const params = useParams<{ address: string }>();
  const address = String(params?.address ?? "").toLowerCase();
  const [report, setReport] = useState<Report | null>(null);
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(true);
  usePageTitle(report ? `${report.token.symbol} scan` : "Scanning");

  const run = useCallback(async () => {
    if (!isAddress(address)) { setError("That doesn't look like a valid 0x token address."); setBusy(false); return; }
    setBusy(true); setError(undefined);
    try {
      const r = await scan(address);
      setReport(r);
      saveRecent(r);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }, [address]);

  useEffect(() => { setReport(null); run(); window.scrollTo({ top: 0 }); }, [run]);

  return (
    <div className="wrap page">
      <div className="page-search"><SearchBar size="small" /></div>
      {busy ? <ScanLoader address={address} /> : error ? (
        <div className="panel error-card">
          <h1>Scan failed</h1>
          <p>{error}</p>
          <div className="r-actions"><button type="button" onClick={run}>Try again</button><Link href="/trending">Browse trending</Link></div>
        </div>
      ) : report ? <ReportView key={report.scannedAt} report={report} onRescan={run} /> : null}
    </div>
  );
}

"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import Dossier from "@/components/Dossier";
import SearchBar from "@/components/SearchBar";
import { usePageTitle } from "@/components/usePageTitle";
import { rhResearch, saveRecent } from "@/lib/client.ts";
import type { Research } from "@/lib/robinhoodData.ts";

const PLAN = ["Reading the input", "Reading the contract on-chain", "Pulling every pool", "Checking the issuer", "Mapping holders", "Inspecting contract controls", "Scoring the risk", "Writing the brief"];

export default function ScanPage() {
  const params = useParams<{ address: string }>();
  const query = decodeURIComponent(String(params?.address ?? "")).trim();
  const [r, setR] = useState<Research | null>(null);
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(true);
  const [tick, setTick] = useState(0);
  usePageTitle(r ? `${r.stock?.ticker ?? r.token.symbol} on Robinhood Chain` : "Researching");

  const run = useCallback(async () => {
    setBusy(true); setError(undefined); setTick(0);
    const t = setInterval(() => setTick((x) => Math.min(PLAN.length - 1, x + 1)), 380);
    try {
      const res = await rhResearch(query);
      setR(res);
      saveRecent(res);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      clearInterval(t);
      setBusy(false);
    }
  }, [query]);

  useEffect(() => { setR(null); run(); window.scrollTo({ top: 0 }); }, [run]);

  return (
    <div className="wrap page">
      <div className="page-search"><SearchBar size="small" /></div>
      {busy ? (
        <div className="agent-wrap">
          <p className="eyebrow"><span className="rh-dot" /> Agent working on <code>{query.slice(0, 48)}</code></p>
          <ol className="agent-log panel" aria-live="polite">
            {PLAN.map((s, i) => <li key={s} className={i < tick ? "done" : i === tick ? "now" : ""}><span className="mono">{String(i + 1).padStart(2, "0")}</span>{s}</li>)}
          </ol>
        </div>
      ) : error ? (
        <div className="panel error-card">
          <h1>Agent stopped</h1>
          <p>{error}</p>
          <div className="r-actions"><button type="button" onClick={run}>Try again</button><Link href="/trending">Browse trending</Link></div>
        </div>
      ) : r ? <Dossier key={r.generatedAt} r={r} onRescan={run} /> : null}
    </div>
  );
}

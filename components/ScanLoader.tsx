"use client";

import { useEffect, useState } from "react";

const STEPS = [
  "Reading the contract on Base",
  "Running GoPlus security checks",
  "Simulating a buy and a sell",
  "Measuring liquidity and LP locks",
  "Mapping the top holders",
  "Scoring the risk",
];

export default function ScanLoader({ address }: { address?: string }) {
  const [i, setI] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setI((n) => Math.min(n + 1, STEPS.length - 1)), 520);
    return () => clearInterval(t);
  }, []);
  return (
    <div className="scan-loader panel" role="status" aria-live="polite">
      <div className="big-radar" aria-hidden>
        <span className="ring r1" /><span className="ring r2" /><span className="ring r3" />
        <span className="sweep" /><span className="blip b1" /><span className="blip b2" />
      </div>
      <div>
        <p className="sl-title">Scanning{address ? <code> {address.slice(0, 6)}…{address.slice(-4)}</code> : null}</p>
        <ol className="steps-run">
          {STEPS.map((s, n) => <li key={s} className={n < i ? "done" : n === i ? "now" : ""}>{s}</li>)}
        </ol>
      </div>
    </div>
  );
}

"use client";

import type { HistoryPoint } from "@/lib/robinhoodData.ts";
import { usd } from "./RhTable";

const day = (t: number) => new Date(t).toLocaleDateString("en-US", { month: "short", day: "numeric" });
const pct = (a: number | null, b: number | null) => (a && b !== null ? ((b - a) / a) * 100 : null);

/** Risk score over time, with what changed since the first stored check. */
export default function ScoreHistory({ points }: { points: HistoryPoint[] }) {
  if (points.length < 2) {
    return (
      <section className="history panel">
        <h2>Score history</h2>
        <p className="muted">First check recorded{points[0] ? ` on ${day(points[0].t)}` : ""}. Outlaw re-checks tokens daily, so the trend builds from here.</p>
      </section>
    );
  }
  const W = 640, H = 140, P = 8;
  const t0 = points[0].t, t1 = points[points.length - 1].t || t0 + 1;
  const x = (t: number) => P + ((t - t0) / Math.max(1, t1 - t0)) * (W - 2 * P);
  const y = (s: number) => H - P - (s / 100) * (H - 2 * P);
  const line = points.map((p, i) => `${i ? "L" : "M"}${x(p.t).toFixed(1)} ${y(p.s).toFixed(1)}`).join(" ");
  const area = `${line} L${x(t1).toFixed(1)} ${H - P} L${x(t0).toFixed(1)} ${H - P} Z`;
  const first = points[0], last = points[points.length - 1];
  const ds = last.s - first.s;
  const dl = pct(first.l, last.l);
  const dh = first.h !== null && last.h !== null ? last.h - first.h : null;
  const color = ds > 0 ? "#ff6b6b" : ds < 0 ? "#39ff88" : "#9fbfab";
  return (
    <section className="history panel">
      <div className="h-head">
        <h2>Score history</h2>
        <span className="muted small">{points.length} checks since {day(first.t)}</span>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-chart" preserveAspectRatio="none" aria-label="Risk score over time">
        {[20, 45, 70].map((g) => <line key={g} x1={0} x2={W} y1={y(g)} y2={y(g)} stroke="rgba(160,255,200,.08)" strokeDasharray="3 5" />)}
        <path d={area} fill={`${color}18`} />
        <path d={line} fill="none" stroke={color} strokeWidth={2.4} vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
        <circle cx={x(last.t)} cy={y(last.s)} r={4} fill={color} />
      </svg>
      <div className="h-deltas">
        <div><span>Risk score</span><b style={{ color }}>{first.s} → {last.s}{ds ? ` (${ds > 0 ? "+" : ""}${ds})` : ""}</b></div>
        <div><span>Liquidity</span><b style={{ color: dl === null ? undefined : dl < -30 ? "#ff6b6b" : dl > 0 ? "#39ff88" : undefined }}>{usd(last.l)}{dl !== null ? ` (${dl > 0 ? "+" : ""}${dl.toFixed(0)}%)` : ""}</b></div>
        <div><span>Holders</span><b>{last.h?.toLocaleString("en-US") ?? "–"}{dh ? ` (${dh > 0 ? "+" : ""}${dh.toLocaleString("en-US")})` : ""}</b></div>
      </div>
    </section>
  );
}

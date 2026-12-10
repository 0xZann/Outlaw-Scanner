"use client";

import { useState } from "react";
import type { Grade } from "@/lib/robinhoodData.ts";

export const GRADE_COLOR: Record<Grade | "Honeypot", string> = {
  Low: "#22c55e",
  Medium: "#eab308",
  High: "#f97316",
  Critical: "#ef4444",
  Honeypot: "#ef4444",
};

export function GradeBadge({ grade, small }: { grade: Grade | "Honeypot"; small?: boolean }) {
  return (
    <span className={`badge ${small ? "sm" : ""}`} style={{ color: GRADE_COLOR[grade], background: `${GRADE_COLOR[grade]}1f`, borderColor: `${GRADE_COLOR[grade]}55` }}>
      <i style={{ background: GRADE_COLOR[grade] }} />
      {grade === "Honeypot" ? "Honeypot" : `${grade} risk`}
    </span>
  );
}

export function Change({ v }: { v: number | null }) {
  if (v === null) return <span className="muted">–</span>;
  const cls = v > 0 ? "up" : v < 0 ? "down" : "";
  return <span className={`chg ${cls}`}>{v > 0 ? "+" : ""}{Math.abs(v) >= 1000 ? Math.round(v).toLocaleString("en-US") : v.toFixed(1)}%</span>;
}

export function price(n: number | null): string {
  if (n === null) return "–";
  if (n >= 1) return `$${n.toLocaleString("en-US", { maximumFractionDigits: 4 })}`;
  if (n === 0) return "$0";
  const s = n.toFixed(20);
  const m = s.match(/^0\.(0+)(\d{1,4})/);
  if (m && m[1].length >= 4) return `$0.0${String(m[1].length).replace(/\d/g, (d) => "₀₁₂₃₄₅₆₇₈₉"[+d])}${m[2]}`;
  return `$${n.toPrecision(4)}`;
}

export function ago(iso: string | null | number): string {
  if (iso === null) return "–";
  const ms = Date.now() - (typeof iso === "number" ? iso : new Date(iso).getTime());
  if (!Number.isFinite(ms)) return "–";
  const m = Math.max(0, Math.round(ms / 60000));
  if (m < 60) return `${m}m`;
  const h = Math.round(m / 60);
  if (h < 48) return `${h}h`;
  const d = Math.round(h / 24);
  return d < 60 ? `${d}d` : `${Math.round(d / 30)}mo`;
}

function hash(str: string) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

/** Deterministic pattern from an address, used when a token has no logo anywhere. */
export function Identicon({ seed, size }: { seed: string; size: number }) {
  const h = hash(seed.toLowerCase() || "x");
  const hue = h % 360;
  const hue2 = (hue + 40 + ((h >> 9) % 80)) % 360;
  const cells: [number, number][] = [];
  let bits = hash(seed + "cells");
  for (let y = 0; y < 5; y++) for (let x = 0; x < 3; x++) {
    if (bits & 1) { cells.push([x, y]); if (x < 2) cells.push([4 - x, y]); }
    bits = bits >>> 1 || hash(seed + y + x);
  }
  const id = `idg${h.toString(36)}`;
  return (
    <svg viewBox="0 0 10 10" width={size} height={size} aria-hidden>
      <defs><linearGradient id={id} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={`hsl(${hue} 70% 46%)`} /><stop offset="1" stopColor={`hsl(${hue2} 75% 30%)`} /></linearGradient></defs>
      <rect width="10" height="10" fill={`url(#${id})`} />
      {cells.map(([x, y], i) => <rect key={i} x={1.25 + x * 1.5} y={1.25 + y * 1.5} width="1.5" height="1.5" fill={`hsl(${hue} 90% 85%)`} opacity=".9" />)}
    </svg>
  );
}

/** Token logo with a fallback chain: src, then fallback (e.g. the Robinhood mark for Stock Tokens), then a generated pattern. */
export function TokenAvatar({ src, fallback, symbol, address, size = 36, stock }: { src?: string; fallback?: string; symbol: string; address?: string; size?: number; stock?: boolean }) {
  const list = [src, fallback].filter((x): x is string => !!x);
  const [i, setI] = useState(0);
  const cur = list[i];
  return (
    <span className={`avatar${stock && i === 0 ? " stock" : ""}`} style={{ width: size, height: size }} title={symbol} aria-hidden>
      <Identicon seed={address || symbol} size={size} />
      {cur && <img key={cur} src={cur} alt="" loading="lazy" referrerPolicy="no-referrer" onError={() => setI((n) => n + 1)} onLoad={(e) => { if (e.currentTarget.naturalWidth < 24 && i + 1 < list.length) setI((n) => n + 1); }} />}
    </span>
  );
}

export const short = (a: string) => (a && a.length > 12 ? `${a.slice(0, 6)}…${a.slice(-4)}` : a);

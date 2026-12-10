"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { IS_PREVIEW, scanHref, search, type Hit } from "@/lib/client.ts";
import { usd } from "./RhTable";
import { TokenAvatar } from "./ui";
import { RH_LOGO } from "@/lib/robinhoodData.ts";

export default function SearchBar({ size = "big", autoFocus }: { size?: "big" | "small"; autoFocus?: boolean }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [hits, setHits] = useState<Hit[]>([]);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [hint, setHint] = useState<string>();
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => {
    clearTimeout(timer.current);
    setHint(undefined);
    const v = q.trim();
    if (v.length < 2 || v.startsWith("0x")) { setHits([]); setOpen(false); return; }
    timer.current = setTimeout(async () => {
      try {
        const r = await search(v);
        setHits(r); setActive(0); setOpen(true);
        if (!r.length) setHint(IS_PREVIEW ? "Name search runs on the full site. Press Scan to open a sample dossier." : "No live match yet. Press Scan and the agent will dig.");
      } catch { setHits([]); }
    }, 280);
    return () => clearTimeout(timer.current);
  }, [q]);

  const go = (h: Hit) => { setOpen(false); router.push(scanHref(h)); };

  function submit(e?: React.FormEvent) {
    e?.preventDefault();
    const v = q.trim();
    if (!v) return;
    if (open && hits[active]) go(hits[active]);
    else { setOpen(false); router.push(`/scan/${encodeURIComponent(v.replace(/^\$/, ""))}`); }
  }

  function onKey(e: React.KeyboardEvent) {
    if (!open || !hits.length) return;
    if (e.key === "ArrowDown") { e.preventDefault(); setActive((a) => (a + 1) % hits.length); }
    if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => (a - 1 + hits.length) % hits.length); }
    if (e.key === "Escape") setOpen(false);
  }

  return (
    <form className={`search ${size}`} onSubmit={submit} role="search">
      <div className="search-box">
        <svg viewBox="0 0 24 24" aria-hidden width="20" height="20"><circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" strokeWidth="2.2" /><path d="M15.5 15.5 21 21" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" /></svg>
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={onKey}
          onFocus={() => hits.length && setOpen(true)}
          onBlur={() => setTimeout(() => setOpen(false), 150)}
          placeholder="TSLA, a meme name, or a 0x… address"
          aria-label="Ticker, token name or contract address"
          spellCheck={false}
          autoComplete="off"
          autoFocus={autoFocus}
        />
        <button type="submit" disabled={!q.trim()}>Scan</button>
      </div>
      {open && hits.length > 0 && (
        <ul className="hits" role="listbox">
          {hits.map((h, i) => (
            <li key={h.address}>
              <button type="button" className={i === active ? "on" : ""} onMouseEnter={() => setActive(i)} onMouseDown={(e) => e.preventDefault()} onClick={() => go(h)}>
                <TokenAvatar src={h.imageUrl} fallback={h.stock ? RH_LOGO : undefined} stock={!!h.stock} symbol={h.symbol} address={h.address} size={28} />
                <b>{h.symbol}</b><span>{h.name}</span>
                <em>{h.stock ? "Stock Token" : `${usd(h.liquidity)} liq`}</em>
              </button>
            </li>
          ))}
        </ul>
      )}
      {hint && <p className="search-hint">{hint}</p>}
    </form>
  );
}

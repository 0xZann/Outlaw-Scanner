"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { IS_PREVIEW, isAddress, search, type Hit } from "@/lib/client.ts";
import { usd } from "@/lib/analyze.ts";
import { TokenAvatar } from "./ui";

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
    if (v.length < 2 || v.startsWith("0x")) { setHits([]); return; }
    timer.current = setTimeout(async () => {
      try {
        const r = await search(v);
        setHits(r); setActive(0); setOpen(true);
        if (!r.length) setHint(IS_PREVIEW ? "Name search runs on the full site. Paste any address to see the sample report." : "No Base tokens found by that name.");
      } catch { setHits([]); }
    }, 280);
    return () => clearTimeout(timer.current);
  }, [q]);

  const go = (address: string) => { setOpen(false); router.push(`/scan/${address.toLowerCase()}`); };

  function submit(e?: React.FormEvent) {
    e?.preventDefault();
    const v = q.trim();
    if (isAddress(v)) go(v);
    else if (hits[active]) go(hits[active].address);
    else setHint("Paste a full 0x… contract address, or type a token name or ticker.");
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
          placeholder="Paste a Base token address, or search by name"
          aria-label="Token address or name"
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
              <button type="button" className={i === active ? "on" : ""} onMouseEnter={() => setActive(i)} onMouseDown={(e) => e.preventDefault()} onClick={() => go(h.address)}>
                <TokenAvatar src={h.imageUrl} symbol={h.symbol} address={h.address} size={28} />
                <b>{h.symbol}</b><span>{h.name}</span>
                <em>{usd(h.liquidity)} liq</em>
              </button>
            </li>
          ))}
        </ul>
      )}
      {hint && <p className="search-hint">{hint}</p>}
    </form>
  );
}

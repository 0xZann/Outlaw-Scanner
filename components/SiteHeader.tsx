"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import Logo from "./Logo";
import { loadRecent, type Saved } from "@/lib/client.ts";
import { GRADE_COLOR } from "./ui";
import { NAV } from "@/lib/nav.ts";



export default function SiteHeader() {
  const path = usePathname() || "/";
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [recent, setRecent] = useState<Saved[]>([]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => setOpen(false), [path]);

  useEffect(() => {
    if (!open) return;
    setRecent(loadRecent());
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    document.documentElement.classList.add("drawer-lock");
    return () => { document.removeEventListener("keydown", onKey); document.documentElement.classList.remove("drawer-lock"); };
  }, [open]);

  const active = (href: string) => (href === "/" ? path === "/" || path.startsWith("/scan") : path.startsWith(href));

  return (
    <>
      <header className={`topbar ${scrolled || open ? "scrolled" : ""}`}>
        <Link className="brand" href="/" aria-label="Outlaw home"><Logo size={34} /><span>Outlaw</span></Link>
        <nav className="navlinks" aria-label="Main">
          {NAV.slice(0, 6).map((n) => <Link key={n.href} href={n.href} className={active(n.href) ? "on" : ""}>{n.label}</Link>)}
        </nav>
        <span className="chain-pill" title="Robinhood Chain mainnet, chain 4663"><img src="/robinhood.png" alt="" width={18} height={18} /> Robinhood</span>
        <button type="button" className={`burger ${open ? "x" : ""}`} aria-label={open ? "Close menu" : "Open menu"} aria-expanded={open} aria-controls="drawer" onClick={() => setOpen((o) => !o)}>
          <span /><span /><span />
        </button>
      </header>

      <div className={`drawer-scrim ${open ? "on" : ""}`} onClick={() => setOpen(false)} aria-hidden />
      <aside id="drawer" className={`drawer ${open ? "on" : ""}`} aria-label="Menu" aria-hidden={!open}>
        <nav className="drawer-nav">
          {NAV.map((n, i) => (
            <Link key={n.href} href={n.href} className={active(n.href) ? "on" : ""} style={{ transitionDelay: open ? `${80 + i * 45}ms` : "0ms" }} tabIndex={open ? 0 : -1}>
              {n.label}<span aria-hidden>→</span>
            </Link>
          ))}
        </nav>
        <div className="drawer-section">
          <h4>Recent scans</h4>
          {recent.length === 0 ? <p className="muted">Nothing yet.</p> : (
            <ul>
              {recent.slice(0, 5).map((r) => (
                <li key={r.address}>
                  <Link href={`/scan/${r.key}`} tabIndex={open ? 0 : -1}>
                    <b>${r.symbol}</b><span>{r.name}</span><em style={{ background: GRADE_COLOR[r.grade] }}>{r.score}</em>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
        <p className="drawer-note">No wallet needed. Outlaw only reads public data on Robinhood Chain. Not financial advice.</p>
      </aside>
    </>
  );
}

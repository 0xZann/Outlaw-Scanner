"use client";

import { useEffect, useState } from "react";
import Logo from "./Logo";

const DURATION = 4500;
const KEY = "outlaw:intro-seen";
const LINES = [
  "Connecting to Base mainnet",
  "Loading GoPlus security engine",
  "Arming honeypot simulator",
  "Syncing trending pairs",
  "Radar online",
];

/** Full-screen intro shown once per browser session, 4.5 seconds. */
export default function Splash() {
  const [state, setState] = useState<"off" | "on" | "leaving">("off");
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    let seen = false;
    try { seen = sessionStorage.getItem(KEY) === "1"; } catch { /* storage unavailable */ }
    if (seen) return;
    try { sessionStorage.setItem(KEY, "1"); } catch { /* ignore */ }
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const total = reduced ? 1200 : DURATION;
    setState("on");
    document.documentElement.classList.add("intro-lock");
    const start = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / total);
      setProgress(t);
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    const leave = setTimeout(() => setState("leaving"), total);
    const done = setTimeout(() => { setState("off"); document.documentElement.classList.remove("intro-lock"); }, total + 650);
    return () => { cancelAnimationFrame(raf); clearTimeout(leave); clearTimeout(done); document.documentElement.classList.remove("intro-lock"); };
  }, []);

  function skip() {
    setState("leaving");
    setTimeout(() => { setState("off"); document.documentElement.classList.remove("intro-lock"); }, 500);
  }

  if (state === "off") return null;
  const shown = Math.min(LINES.length, Math.floor(progress * (LINES.length + 0.6)));
  return (
    <div className={`splash ${state === "leaving" ? "leaving" : ""}`} role="dialog" aria-label="Loading Outlaw">
      <div className="splash-grid" aria-hidden />
      <div className="splash-core">
        <div className="splash-radar" aria-hidden>
          <span className="pulse p1" /><span className="pulse p2" /><span className="pulse p3" />
          <span className="sweep" />
          <div className="splash-logo"><Logo size={88} /></div>
        </div>
        <h1 className="splash-word" aria-label="Outlaw">
          {"OUTLAW".split("").map((c, i) => <span key={i} style={{ animationDelay: `${600 + i * 90}ms` }}>{c}</span>)}
        </h1>
        <p className="splash-tag">Token intelligence for Base</p>
        <div className="splash-bar" aria-hidden><i style={{ transform: `scaleX(${progress})` }} /></div>
        <ul className="splash-log" aria-hidden>
          {LINES.slice(0, shown).map((l, i) => (
            <li key={l}><span className={i === shown - 1 && progress < 1 ? "dot run" : "dot"} />{l}{i < shown - 1 || progress >= 1 ? <em>ok</em> : null}</li>
          ))}
        </ul>
        <span className="splash-pct">{Math.round(progress * 100)}%</span>
      </div>
      <button type="button" className="splash-skip" onClick={skip}>Skip intro</button>
    </div>
  );
}

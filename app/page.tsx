"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import SearchBar from "@/components/SearchBar";
import TokenTable from "@/components/TokenTable";
import { GRADE_COLOR } from "@/components/ui";
import { useReveal } from "@/components/useReveal";
import { usePageTitle } from "@/components/usePageTitle";
import { IS_PREVIEW, loadRecent, type Recent } from "@/lib/client.ts";
import { SAMPLE_ADDRESS } from "@/lib/sample.ts";

const STATS = [
  ["4", "data sources per scan"],
  ["25+", "security checks"],
  ["Live", "buy and sell simulation"],
  ["0", "wallets to connect"],
];

const STEPS = [
  ["Paste or pick a token", "Drop in any Base contract address, search by name, or pick one from Trending."],
  ["Outlaw runs the checks", "Honeypot simulation, taxes, admin powers, LP locks, holder concentration and market data, all at once."],
  ["Read the verdict", "A 0-100 risk score, every finding explained, and a plain-language summary in your language."],
];

export default function Home() {
  usePageTitle("");
  const [recent, setRecent] = useState<Recent[]>([]);
  useReveal();
  useEffect(() => {
    const sync = () => setRecent(loadRecent());
    sync();
    window.addEventListener("outlaw:recent", sync);
    return () => window.removeEventListener("outlaw:recent", sync);
  }, []);

  return (
    <>
      <section className="hero">
        <div className="hero-radar" aria-hidden><span className="ring r1" /><span className="ring r2" /><span className="ring r3" /><span className="sweep" /><span className="blip b1" /><span className="blip b2" /><span className="blip b3" /></div>
        <div className="hero-inner">
          <p className="kicker"><i /> Live on Base mainnet</p>
          <h1>Scan it before <em>you ape it.</em></h1>
          <p className="sub">Outlaw checks any Base token for honeypots, hidden taxes, admin powers, unlocked liquidity and whale wallets, then tells you straight what it found.</p>
          <SearchBar />
          <p className="try">
            {IS_PREVIEW ? <>Try it: <Link href={`/scan/${SAMPLE_ADDRESS}`}>open a sample report</Link></> : <>Or browse <Link href="/trending">trending tokens on Base</Link></>}
          </p>
        </div>
      </section>

      <section className="wrap stats" data-reveal>
        {STATS.map(([n, l]) => <div key={l}><b>{n}</b><span>{l}</span></div>)}
      </section>

      <section className="wrap band" data-reveal>
        <div className="band-head">
          <div><h2>Trending on Base</h2><p className="muted">The hottest pools right now, with a quick safety check on each.</p></div>
          <Link href="/trending" className="more-link">View all →</Link>
        </div>
        <TokenTable kind="trending" limit={6} compact />
      </section>

      <section className="wrap band" data-reveal>
        <div className="band-head"><div><h2>How it works</h2><p className="muted">Three steps, about ten seconds.</p></div></div>
        <ol className="how">
          {STEPS.map(([t, d], i) => <li key={t} className="panel" data-reveal style={{ transitionDelay: `${i * 100}ms` }}><span className="num">0{i + 1}</span><h3>{t}</h3><p>{d}</p></li>)}
        </ol>
      </section>

      {recent.length > 0 && (
        <section className="wrap band" data-reveal>
          <div className="band-head"><div><h2>Your recent scans</h2></div></div>
          <ul className="recent">
            {recent.slice(0, 6).map((r) => (
              <li key={r.address}>
                <Link href={`/scan/${r.address}`} className="panel">
                  <span className="sym">${r.symbol}</span><span className="nm">{r.name}</span>
                  <em style={{ color: GRADE_COLOR[r.grade], borderColor: `${GRADE_COLOR[r.grade]}66` }}>{r.score}</em>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="wrap band cta panel" data-reveal>
        <div>
          <h2>See how the score is made</h2>
          <p className="muted">Every rule, every data source and every limitation, in one place.</p>
        </div>
        <Link href="/methodology" className="btn-primary">Read the methodology</Link>
      </section>
    </>
  );
}

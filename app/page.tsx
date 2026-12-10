"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import RhTable from "@/components/RhTable";
import SearchBar from "@/components/SearchBar";
import { GRADE_COLOR } from "@/components/ui";
import { useReveal } from "@/components/useReveal";
import { usePageTitle } from "@/components/usePageTitle";
import { loadRecent, type Saved } from "@/lib/client.ts";

const INDEX = [
  ["01", "Issuer check", "Real Stock Token or an impersonator"],
  ["02", "Every pool", "Liquidity, volume, price spread"],
  ["03", "Holders & controls", "Whales, owner, proxy, source code"],
  ["04", "Agent brief", "A plain-language dossier in seconds"],
];

const STEPS = [
  ["Ask about any token", "Type a Stock Token ticker like TSLA, a meme name, or paste a contract address on Robinhood Chain."],
  ["The agent does the legwork", "It reads the contract over RPC, pulls every pool from DexScreener, maps holders on Blockscout and checks the deployer."],
  ["Read the dossier", "A 0-100 risk score, every signal explained, the agent's trace, and a short brief you can share."],
];

export default function Home() {
  usePageTitle("");
  const [recent, setRecent] = useState<Saved[]>([]);
  useReveal();
  useEffect(() => {
    const sync = () => setRecent(loadRecent());
    sync();
    window.addEventListener("outlaw:recent", sync);
    return () => window.removeEventListener("outlaw:recent", sync);
  }, []);

  return (
    <>
      <section className="hero3">
        <div className="wrap hero3-inner">
          <p className="eyebrow"><img className="rh-badge" src="/robinhood.png" alt="" width={18} height={18} /> Token intelligence · Robinhood Chain</p>
          <h1>Scan it before <em>you ape it.</em></h1>
          <p className="lede">Outlaw&apos;s agent researches any token on Robinhood Chain, from official Stock Tokens to fresh memes, and tells you straight what it found.</p>
          <SearchBar />
          <p className="try">Try <Link href="/scan/TSLA">TSLA</Link> · <Link href="/scan/NVDA">NVDA</Link> · <Link href="/scan/SPCX">SPCX</Link> · or browse <Link href="/trending">trending</Link></p>
        </div>
        <ol className="wrap hero-index" aria-label="What the agent checks">
          {INDEX.map(([n, t, d]) => <li key={n}><span className="mono">{n}</span><b>{t}</b><small>{d}</small></li>)}
        </ol>
      </section>

      <section className="wrap band" data-reveal>
        <div className="band-head">
          <div><p className="eyebrow">01 · Live</p><h2>Trending on <em>Robinhood Chain</em></h2><p className="muted">Most traded tokens in the last 24 hours. Click one to send the agent in.</p></div>
          <Link href="/trending" className="more-link">View all →</Link>
        </div>
        <RhTable kind="tokens" limit={6} />
      </section>

      <section className="wrap band" data-reveal>
        <div className="band-head">
          <div><p className="eyebrow">02 · Equities on-chain</p><h2>Stock <em>Tokens</em></h2><p className="muted">Robinhood&apos;s tokenised shares, with live on-chain liquidity.</p></div>
          <Link href="/stocks" className="more-link">All Stock Tokens →</Link>
        </div>
        <RhTable kind="stocks" limit={6} />
      </section>

      <section className="wrap band" data-reveal>
        <div className="band-head"><div><p className="eyebrow">03 · Process</p><h2>Three steps, about ten seconds.</h2></div></div>
        <ol className="how">
          {STEPS.map(([t, d], i) => <li key={t} className="panel" data-tilt="4" data-reveal style={{ transitionDelay: `${i * 100}ms` }}><span className="num">0{i + 1}</span><h3>{t}</h3><p>{d}</p></li>)}
        </ol>
      </section>

      {recent.length > 0 && (
        <section className="wrap band" data-reveal>
          <div className="band-head"><div><h2>Your recent research</h2></div></div>
          <ul className="recent">
            {recent.slice(0, 6).map((r) => (
              <li key={r.address}>
                <Link href={`/scan/${r.key}`} className="panel">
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

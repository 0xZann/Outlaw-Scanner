import Link from "next/link";
import Logo from "./Logo";
import { NAV } from "@/lib/nav.ts";

const SOURCES = [
  { label: "GoPlus Security", url: "https://gopluslabs.io" },
  { label: "Honeypot.is", url: "https://honeypot.is" },
  { label: "DexScreener", url: "https://dexscreener.com" },
  { label: "GeckoTerminal", url: "https://www.geckoterminal.com" },
  { label: "Blockscout", url: "https://base.blockscout.com" },
];

export default function SiteFooter() {
  return (
    <footer className="site-foot">
      <div className="foot-grid">
        <div>
          <div className="brand"><Logo size={30} /><span>Outlaw</span></div>
          <p className="muted">Token intelligence for Base. Scan any token for honeypots, taxes, admin powers, locked liquidity and whale wallets before you buy.</p>
        </div>
        <div>
          <h4>Product</h4>
          <ul>{NAV.map((n) => <li key={n.href}><Link href={n.href}>{n.label}</Link></li>)}</ul>
        </div>
        <div>
          <h4>Data sources</h4>
          <ul>{SOURCES.map((s) => <li key={s.url}><a href={s.url} target="_blank" rel="noreferrer">{s.label}</a></li>)}</ul>
        </div>
      </div>
      <p className="foot-legal">Outlaw is an independent tool. Scores are automated and can be wrong; a low score is not a guarantee of safety. Nothing here is financial advice.</p>
    </footer>
  );
}

import Link from "next/link";
import Logo from "./Logo";
import { NAV } from "@/lib/nav.ts";

const SOURCES = [
  { label: "Robinhood Chain docs", url: "https://docs.robinhood.com/chain/" },
  { label: "Blockscout", url: "https://robinhoodchain.blockscout.com" },
  { label: "DexScreener", url: "https://dexscreener.com/robinhood" },
]

export default function SiteFooter() {
  return (
    <footer className="site-foot">
      <div className="foot-grid">
        <div>
          <div className="brand"><Logo size={30} /><span>Outlaw</span></div>
          <p className="muted">Token intelligence for Robinhood Chain. An on-chain research agent for Stock Tokens and memes. Check it before you trade.</p>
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
      <p className="foot-legal">Outlaw is an independent tool. Scores are automated and can be wrong; a low score is not a guarantee of safety. Nothing here is financial advice. Robinhood and the feather logo are trademarks of Robinhood Markets, Inc.; Outlaw is an independent project and is not affiliated with or endorsed by Robinhood.</p>
    </footer>
  );
}

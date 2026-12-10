"use client";

import { IS_PREVIEW } from "@/lib/client.ts";

/** Live price chart embedded from DexScreener for the token's main pair. */
export default function PriceChart({ pair, chain = "robinhood" }: { pair: string | null; chain?: string }) {
  if (!pair) return null;
  return (
    <section className="panel chart rise" style={{ animationDelay: "500ms" }}>
      <div className="chart-head"><h2>Price chart</h2><a href={`https://dexscreener.com/${chain}/${pair}`} target="_blank" rel="noreferrer">Open on DexScreener ↗</a></div>
      {IS_PREVIEW ? <div className="chart-ph muted">The live chart loads on the full site.</div> : (
        <iframe
          title="Price chart"
          src={`https://dexscreener.com/${chain}/${pair}?embed=1&theme=dark&trades=0&info=0&chartLeftToolbar=0&loadChartSettings=0`}
          loading="lazy"
          referrerPolicy="no-referrer"
        />
      )}
    </section>
  );
}

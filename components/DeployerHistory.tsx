"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { deployer, type DeployedToken } from "@/lib/client.ts";
import { GradeBadge, ago, short } from "./ui";
import type { Grade } from "@/lib/types.ts";

export default function DeployerHistory({ creator, current }: { creator: string | null; current: string }) {
  const [items, setItems] = useState<DeployedToken[] | null>(null);
  useEffect(() => {
    if (!creator) { setItems([]); return; }
    let live = true;
    deployer(creator).then((x) => live && setItems(x)).catch(() => live && setItems([]));
    return () => { live = false; };
  }, [creator]);

  const others = (items ?? []).filter((t) => t.address !== current);
  const bad = others.filter((t) => t.grade === "Honeypot" || t.grade === "Critical").length;
  return (
    <section className="panel deployer rise" style={{ animationDelay: "800ms" }}>
      <h2>Deployer history</h2>
      {!creator ? <p className="muted small">Creator unknown.</p>
        : items === null ? <p className="muted small shimmer">Looking up the deployer…</p>
        : others.length === 0 ? <p className="muted small">No other contracts found from {short(creator)}.</p>
        : (
          <>
            <p className={`small ${bad ? "warn-text" : "muted"}`}>{others.length} other contract{others.length > 1 ? "s" : ""} from this wallet{bad ? `, ${bad} flagged as honeypot or critical` : ""}.</p>
            <ul>
              {others.slice(0, 8).map((t) => (
                <li key={t.address}>
                  <Link href={`/scan/${t.address}`}><b>{t.symbol || t.name || short(t.address)}</b><span>{ago(t.createdAt)}</span></Link>
                  {t.grade ? <GradeBadge grade={t.grade as Grade | "Honeypot"} small /> : <span className="muted small">Not a token</span>}
                </li>
              ))}
            </ul>
          </>
        )}
    </section>
  );
}

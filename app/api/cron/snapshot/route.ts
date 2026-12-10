import { NextResponse } from "next/server";
import { listFakes, listTokens, research } from "@/lib/robinhood.ts";
import { STOCKS } from "@/lib/robinhoodData.ts";
import { recordFake, recordPoint, storeEnabled } from "@/lib/store.ts";

export const runtime = "nodejs";
export const maxDuration = 60;

/**
 * Daily job (vercel.json): re-scan every Stock Token and the top trending tokens so score history
 * grows even when nobody visits, and log any impostors. Protected by CRON_SECRET when it is set.
 */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (secret && req.headers.get("authorization") !== `Bearer ${secret}`) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!storeEnabled) return NextResponse.json({ ok: false, reason: "No database configured" });

  const started = Date.now();
  const tokens = (await listTokens().catch(() => [])).slice(0, 9).map((t) => t.address);
  const queue = [...STOCKS.map((s) => s.address), ...tokens];
  let done = 0;
  const worker = async () => {
    while (queue.length && Date.now() - started < 45_000) {
      const a = queue.shift()!;
      try {
        const r = await research(a);
        await recordPoint(r.address, { t: Date.now(), s: r.score, l: r.market.liquidity, h: r.contract.holders, p: r.market.priceUsd });
        done++;
      } catch { /* skip this one */ }
    }
  };
  await Promise.all([worker(), worker(), worker(), worker()]);
  const fakes = await listFakes().catch(() => []);
  await Promise.all(fakes.map((f) => recordFake(f.address)));
  return NextResponse.json({ ok: true, snapshotted: done, fakes: fakes.length, ms: Date.now() - started });
}

import { NextResponse } from "next/server";
import { listFakes } from "@/lib/robinhood.ts";
import { limited } from "@/lib/guard.ts";
import { fakeCounts, fakeFirstSeen, recordFake, storeEnabled } from "@/lib/store.ts";

export const runtime = "nodejs";
export const maxDuration = 30;

export async function GET(req: Request) {
  if (limited(req, "rh-fakes", 30)) return NextResponse.json({ error: "Too many requests. Wait a minute." }, { status: 429 });
  try {
    const items = await listFakes();
    let counts: { recent: number; total: number } | null = null;
    if (storeEnabled) {
      await Promise.all(items.map((f) => recordFake(f.address)));
      const [c, seen] = await Promise.all([fakeCounts(7), fakeFirstSeen(items.map((f) => f.address))]);
      counts = c;
      items.forEach((f) => (f.firstSeen = seen[f.address] ?? null));
    }
    return NextResponse.json({ items, counts }, { headers: { "Cache-Control": "public, s-maxage=120, stale-while-revalidate=300" } });
  } catch {
    return NextResponse.json({ error: "The impostor sweep is unavailable right now." }, { status: 502 });
  }
}

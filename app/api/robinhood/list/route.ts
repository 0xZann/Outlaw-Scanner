import { NextResponse } from "next/server";
import { listStocks, listTokens } from "@/lib/robinhood.ts";
import { limited } from "@/lib/guard.ts";

export const runtime = "nodejs";

export async function GET(req: Request) {
  if (limited(req, "rh-list", 60)) return NextResponse.json({ error: "Too many requests. Wait a minute." }, { status: 429 });
  const k = new URL(req.url).searchParams.get("kind");
  const kind = k === "tokens" || k === "new" ? k : "stocks";
  try {
    const items = kind === "stocks" ? await listStocks() : kind === "new" ? [...(await listTokens())].sort((a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0)) : await listTokens();
    return NextResponse.json({ items }, { headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=120" } });
  } catch {
    return NextResponse.json({ error: "Robinhood Chain data is unavailable right now." }, { status: 502 });
  }
}

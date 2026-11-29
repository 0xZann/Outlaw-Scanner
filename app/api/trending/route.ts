import { NextResponse } from "next/server";
import { limited } from "@/lib/guard.ts";
import { listPools } from "@/lib/explorer.ts";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  if (limited(req, "list", 60)) return NextResponse.json({ items: [], error: "Too many requests." }, { status: 429 });
  const sp = new URL(req.url).searchParams;
  const kind = sp.get("kind") === "new" ? "new" : "trending";
  const page = Number(sp.get("page") ?? 1);
  const items = await listPools(kind, page);
  return NextResponse.json({ items }, { headers: { "Cache-Control": "s-maxage=60, stale-while-revalidate=120" } });
}

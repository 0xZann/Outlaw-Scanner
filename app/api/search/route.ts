import { NextResponse } from "next/server";
import { limited } from "@/lib/guard.ts";
import { searchTokens } from "@/lib/explorer.ts";

export const runtime = "nodejs";

export async function GET(req: Request) {
  if (limited(req, "list", 60)) return NextResponse.json({ items: [], error: "Too many requests." }, { status: 429 });
  const q = (new URL(req.url).searchParams.get("q") ?? "").trim();
  if (q.length < 2) return NextResponse.json({ items: [] });
  return NextResponse.json({ items: await searchTokens(q) });
}

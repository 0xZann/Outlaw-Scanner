import { NextResponse } from "next/server";
import { searchTokens } from "@/lib/robinhood.ts";
import { limited } from "@/lib/guard.ts";

export const runtime = "nodejs";

export async function GET(req: Request) {
  const q = (new URL(req.url).searchParams.get("q") ?? "").trim();
  if (q.length < 2) return NextResponse.json({ items: [] });
  if (limited(req, "rh-search", 60)) return NextResponse.json({ error: "Too many requests. Wait a minute." }, { status: 429 });
  return NextResponse.json({ items: await searchTokens(q) });
}

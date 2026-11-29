import { NextResponse } from "next/server";
import { searchTokens } from "@/lib/explorer.ts";

export const runtime = "nodejs";

export async function GET(req: Request) {
  const q = (new URL(req.url).searchParams.get("q") ?? "").trim();
  if (q.length < 2) return NextResponse.json({ items: [] });
  return NextResponse.json({ items: await searchTokens(q) });
}

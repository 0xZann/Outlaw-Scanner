import { NextResponse } from "next/server";
import { ScanError, scanToken } from "@/lib/explorer.ts";
import { limited } from "@/lib/guard.ts";

export const runtime = "nodejs";

export async function GET(req: Request) {
  if (limited(req, "scan", 20)) return NextResponse.json({ error: "Too many scans from your connection. Try again in a minute." }, { status: 429 });
  const address = new URL(req.url).searchParams.get("address") ?? "";
  try {
    const report = await scanToken(address);
    return NextResponse.json(report, { headers: { "Cache-Control": "s-maxage=60, stale-while-revalidate=120" } });
  } catch (err) {
    if (err instanceof ScanError) return NextResponse.json({ error: err.message }, { status: err.status });
    return NextResponse.json({ error: "Scan failed. The explorer may be busy, try again in a moment." }, { status: 502 });
  }
}

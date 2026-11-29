import { NextResponse } from "next/server";
import { ScanError, scanToken } from "@/lib/explorer.ts";

export const runtime = "nodejs";

export async function GET(req: Request) {
  const address = new URL(req.url).searchParams.get("address") ?? "";
  try {
    const report = await scanToken(address);
    return NextResponse.json(report, { headers: { "Cache-Control": "s-maxage=60, stale-while-revalidate=120" } });
  } catch (err) {
    if (err instanceof ScanError) return NextResponse.json({ error: err.message }, { status: err.status });
    return NextResponse.json({ error: "Scan failed. The explorer may be busy, try again in a moment." }, { status: 502 });
  }
}

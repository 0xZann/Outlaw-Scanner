import { NextResponse } from "next/server";
import { deployerHistory } from "@/lib/explorer.ts";
import { limited } from "@/lib/guard.ts";

export const runtime = "nodejs";

export async function GET(req: Request) {
  if (limited(req, "deployer", 30)) return NextResponse.json({ error: "Too many requests. Try again in a minute." }, { status: 429 });
  const address = new URL(req.url).searchParams.get("address") ?? "";
  return NextResponse.json({ items: await deployerHistory(address) });
}

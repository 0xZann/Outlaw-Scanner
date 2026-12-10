import { NextResponse } from "next/server";
import { parseBrief, research, ResearchError, RESEARCH_SYSTEM, ruleBrief } from "@/lib/robinhood.ts";
import { limited } from "@/lib/guard.ts";
import type { Research } from "@/lib/robinhoodData.ts";

export const runtime = "nodejs";
export const maxDuration = 30;

async function geminiBrief(dossier: Omit<Research, "brief" | "briefSource">): Promise<Research["brief"] | null> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) return null;
  const model = process.env.GEMINI_MODEL || "gemini-flash-latest";
  const { steps: _s, links: _l, ...facts } = dossier;
  try {
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: RESEARCH_SYSTEM }] },
        contents: [{ role: "user", parts: [{ text: `Dossier:\n${JSON.stringify(facts)}` }] }],
        generationConfig: { temperature: 0.5, maxOutputTokens: 500 },
      }),
      signal: AbortSignal.timeout(15000),
    });
    if (!res.ok) return null;
    const data = await res.json();
    const text = (data?.candidates?.[0]?.content?.parts ?? []).map((p: { text?: string }) => p.text ?? "").join("");
    return parseBrief(text);
  } catch {
    return null;
  }
}

export async function GET(req: Request) {
  const q = (new URL(req.url).searchParams.get("q") ?? "").trim().slice(0, 80);
  if (!q) return NextResponse.json({ error: "Type a ticker, token name or contract address." }, { status: 400 });
  if (limited(req, "rh-research", 15)) return NextResponse.json({ error: "Too many requests. Wait a minute." }, { status: 429 });
  try {
    const dossier = await research(q);
    const ai = limited(req, "rh-brief", 10) ? null : await geminiBrief(dossier);
    const out: Research = { ...dossier, brief: ai ?? ruleBrief(dossier), briefSource: ai ? "ai" : "rules" };
    return NextResponse.json(out);
  } catch (e) {
    if (e instanceof ResearchError) return NextResponse.json({ error: e.message }, { status: e.status });
    return NextResponse.json({ error: "The research agent hit a snag. Try again in a moment." }, { status: 502 });
  }
}

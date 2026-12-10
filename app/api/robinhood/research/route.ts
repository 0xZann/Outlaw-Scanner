import { NextResponse } from "next/server";
import { parseBrief, research, ResearchError, RESEARCH_SYSTEM, ruleBrief } from "@/lib/robinhood.ts";
import { limited } from "@/lib/guard.ts";
import type { Research } from "@/lib/robinhoodData.ts";
import { getHistory, recordFake, recordPoint, storeEnabled } from "@/lib/store.ts";

export const runtime = "nodejs";
export const maxDuration = 30;

async function geminiBrief(dossier: Omit<Research, "brief" | "briefSource">): Promise<Research["brief"] | null> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) return null;
  // Flash-Lite answers in a second or two without a long thinking phase, which keeps the agent snappy.
  const model = process.env.GEMINI_MODEL || "gemini-flash-lite-latest";
  const { steps: _s, links: _l, ...facts } = dossier;
  try {
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: RESEARCH_SYSTEM }] },
        contents: [{ role: "user", parts: [{ text: `Dossier:\n${JSON.stringify(facts)}` }] }],
        // Newer Gemini models spend output tokens on "thinking" first, so leave plenty of room for the answer.
        generationConfig: { temperature: 0.5, maxOutputTokens: 1024 },
      }),
      signal: AbortSignal.timeout(9000),
    });
    if (!res.ok) {
      console.error("Gemini brief failed", res.status, (await res.text()).slice(0, 300));
      return null;
    }
    const data = await res.json();
    const parts: { text?: string; thought?: boolean }[] = data?.candidates?.[0]?.content?.parts ?? [];
    const text = parts.filter((p) => !p.thought).map((p) => p.text ?? "").join("").trim();
    const parsed = parseBrief(text);
    if (parsed) return parsed;
    if (text.length > 40) return [{ label: "Brief", text: text.replace(/[*#_`]/g, "").replace(/\s+/g, " ").slice(0, 900) }];
    console.error("Gemini brief unusable", data?.candidates?.[0]?.finishReason, text.slice(0, 200));
    return null;
  } catch (e) {
    console.error("Gemini brief error", e);
    return null;
  }
}

export async function GET(req: Request) {
  const q = (new URL(req.url).searchParams.get("q") ?? "").trim().slice(0, 80);
  if (!q) return NextResponse.json({ error: "Type a ticker, token name or contract address." }, { status: 400 });
  if (limited(req, "rh-research", 15)) return NextResponse.json({ error: "Too many requests. Wait a minute." }, { status: 429 });
  try {
    const dossier = await research(q);
    // Save this observation (at most one per 30 min per token) and read the history back, alongside the brief.
    const point = { t: Date.now(), s: dossier.score, l: dossier.market.liquidity, h: dossier.contract.holders, p: dossier.market.priceUsd };
    const [ai, history] = await Promise.all([
      limited(req, "rh-brief", 10) ? Promise.resolve(null) : geminiBrief(dossier),
      storeEnabled
        ? Promise.all([recordPoint(dossier.address, point), dossier.official === false ? recordFake(dossier.address) : null]).then(() => getHistory(dossier.address))
        : Promise.resolve(undefined),
    ]);
    const out: Research = { ...dossier, brief: ai ?? ruleBrief(dossier), briefSource: ai ? "ai" : "rules", history, historyEnabled: storeEnabled };
    return NextResponse.json(out);
  } catch (e) {
    if (e instanceof ResearchError) return NextResponse.json({ error: e.message }, { status: e.status });
    return NextResponse.json({ error: "The research agent hit a snag. Try again in a moment." }, { status: 502 });
  }
}

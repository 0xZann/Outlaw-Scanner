import { NextResponse } from "next/server";
import { VERDICT_SYSTEM, verdictPrompt } from "@/lib/agent.ts";
import { ruleVerdict } from "@/lib/verdictRules.ts";
import type { Report } from "@/lib/types.ts";
import { limited } from "@/lib/guard.ts";

export const runtime = "nodejs";

/** Gemini (free tier) when GEMINI_API_KEY is set; otherwise, or on any error, a free rule-based verdict. */
async function geminiVerdict(report: Report, language: string): Promise<string | null> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) return null;
  const model = process.env.GEMINI_MODEL || "gemini-flash-latest";
  try {
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: VERDICT_SYSTEM }] },
        contents: [{ role: "user", parts: [{ text: verdictPrompt(report, language) }] }],
        generationConfig: { temperature: 0.6, maxOutputTokens: 400 },
      }),
      signal: AbortSignal.timeout(15000),
    });
    if (!res.ok) return null;
    const data = await res.json();
    const text = (data?.candidates?.[0]?.content?.parts ?? []).map((p: { text?: string }) => p.text ?? "").join("").trim();
    return text || null;
  } catch {
    return null;
  }
}

export async function POST(req: Request) {
  let report: Report;
  let language = "English";
  try {
    const body = await req.json();
    report = body.report;
    if (typeof body.language === "string") language = body.language.slice(0, 30);
    if (!report?.token || !Array.isArray(report.findings)) throw new Error();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
  const ai = limited(req, "verdict", 15) ? null : await geminiVerdict(report, language);
  if (ai) return NextResponse.json({ verdict: ai, source: "ai" });
  return NextResponse.json({ verdict: ruleVerdict(report, language), source: "rules" });
}

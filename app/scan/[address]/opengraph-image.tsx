import { ImageResponse } from "next/og";
import { scanToken } from "@/lib/explorer.ts";

export const runtime = "nodejs";
export const alt = "Outlaw token scan";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const COLORS: Record<string, string> = { Low: "#22c55e", Medium: "#eab308", High: "#f97316", Critical: "#ef4444" };

export default async function Image({ params }: { params: Promise<{ address: string }> }) {
  const { address } = await params;
  let name = "Token scan", symbol = "", score: number | null = null, grade = "", honeypot = false, img: string | undefined;
  try {
    const r = await scanToken(address);
    name = r.token.name; symbol = r.token.symbol; score = r.score; grade = r.grade; honeypot = r.security.honeypot === true; img = r.token.imageUrl;
  } catch { /* fall back to a generic card */ }
  const color = COLORS[grade] ?? "#3b82f6";
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 64, background: "radial-gradient(900px 500px at 85% 20%, rgba(37,99,235,0.35), transparent 70%), #05070d", color: "#fff", fontFamily: "sans-serif" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 16, fontSize: 34, fontWeight: 800 }}>
          <div style={{ width: 52, height: 52, borderRadius: 14, background: "#2563eb", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <div style={{ width: 30, height: 30, borderRadius: 999, border: "5px solid #05070d", display: "flex" }} />
          </div>
          Outlaw
          <div style={{ display: "flex", marginLeft: "auto", fontSize: 22, color: "#93c5fd", letterSpacing: 4 }}>TOKEN SCAN · BASE</div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 36 }}>
          {img ? <img src={img} width={150} height={150} style={{ borderRadius: 999 }} /> : <div style={{ width: 150, height: 150, borderRadius: 999, background: "#1e3a8a", display: "flex" }} />}
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", fontSize: 76, fontWeight: 800, lineHeight: 1 }}>{name.slice(0, 22)}</div>
            <div style={{ display: "flex", fontSize: 40, color: "#6b8cff", marginTop: 8 }}>{symbol ? `$${symbol.slice(0, 14)}` : address.slice(0, 10)}</div>
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 24 }}>
          {score !== null ? (
            <>
              <div style={{ display: "flex", fontSize: 96, fontWeight: 800, color, lineHeight: 1 }}>{score}</div>
              <div style={{ display: "flex", flexDirection: "column" }}>
                <div style={{ display: "flex", fontSize: 22, color: "#8b9ab3", letterSpacing: 3 }}>RISK SCORE / 100</div>
                <div style={{ display: "flex", fontSize: 40, fontWeight: 800, color }}>{honeypot ? "HONEYPOT" : `${grade} risk`}</div>
              </div>
            </>
          ) : <div style={{ display: "flex", fontSize: 40, color: "#a9b8d0" }}>Scan any Base token before you ape it.</div>}
          <div style={{ display: "flex", marginLeft: "auto", fontSize: 24, color: "#8b9ab3" }}>Not financial advice</div>
        </div>
      </div>
    ),
    size,
  );
}

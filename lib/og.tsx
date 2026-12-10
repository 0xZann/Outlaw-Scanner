import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

/** Shared pieces for the social share cards (1200x630). Every element is flex, as satori requires. */
export const OG_SIZE = { width: 1200, height: 630 };
const COLOR = { Low: "#39ff88", Medium: "#f5c542", High: "#ff9f43", Critical: "#ff4d4d" } as const;

const MARK = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><g stroke-linejoin="round"><path d="M54.517 25 L54.517 45 L32 58 L9.483 45 L9.483 19 L32 6 L49.321 16 L39.794 21.5 L32 17 L19.01 24.5 L19.01 39.5 L32 47 L44.99 39.5 L44.99 30.5 Z" fill="#fff" stroke="#fff" stroke-width="1.2"/><path d="M32 25.5 L37.63 28.75 L37.63 35.25 L32 38.5 L26.37 35.25 L26.37 28.75 Z" fill="#fff" stroke="#fff"/><path d="M57.2 9.6 L61.4 12 L61.4 16.8 L57.2 19.2 L53 16.8 L53 12 Z" fill="#39ff88" stroke="#39ff88"/></g></svg>`;
const MARK_URI = `data:image/svg+xml;base64,${Buffer.from(MARK).toString("base64")}`;

/** Fonts ship with the repo (SIL Open Font License), so cards render the same everywhere, even offline. */
const FONT_FILES = [
  ["serif.woff", "Serif", 400, "normal"],
  ["serif-italic.woff", "Serif", 400, "italic"],
  ["sans-800.woff", "Sans", 800, "normal"],
  ["mono-700.woff", "Mono", 700, "normal"],
] as const;
let fontCache: Promise<{ name: string; data: Buffer; weight: 400 | 700 | 800; style: "normal" | "italic" }[]> | null = null;
function fonts() {
  fontCache ??= Promise.all(FONT_FILES.map(async ([file, name, weight, style]) => ({ name, data: await readFile(join(process.cwd(), "assets/fonts", file)), weight, style })));
  return fontCache;
}

function Frame({ children }: { children: React.ReactNode }) {
  return (
    <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", background: "#040806", color: "#f3fff7", fontFamily: "Sans", position: "relative", padding: "56px 64px" }}>
      <div style={{ position: "absolute", left: -160, top: -220, width: 720, height: 620, display: "flex", borderRadius: 9999, background: "radial-gradient(circle, rgba(34,229,122,.28), rgba(34,229,122,0) 65%)" }} />
      <div style={{ position: "absolute", right: -200, bottom: -260, width: 760, height: 640, display: "flex", borderRadius: 9999, background: "radial-gradient(circle, rgba(19,192,95,.16), rgba(19,192,95,0) 65%)" }} />
      <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
        <img src={MARK_URI} width={46} height={46} alt="" />
        <div style={{ display: "flex", fontSize: 32, fontWeight: 800 }}>Outlaw</div>
        <div style={{ display: "flex", marginLeft: "auto", fontFamily: "Mono", fontSize: 17, letterSpacing: 3, color: "#9fbfab" }}>ROBINHOOD CHAIN</div>
      </div>
      {children}
    </div>
  );
}

export async function siteCard() {
  return new ImageResponse(
    (
      <Frame>
        <div style={{ display: "flex", flexDirection: "column", marginTop: "auto" }}>
          <div style={{ display: "flex", fontFamily: "Serif", fontSize: 112, lineHeight: 1, letterSpacing: -2 }}>Scan it before</div>
          <div style={{ display: "flex", fontFamily: "Serif", fontStyle: "italic", fontSize: 112, lineHeight: 1.05, color: "#39ff88", letterSpacing: -2 }}>you ape it.</div>
          <div style={{ display: "flex", marginTop: 28, fontFamily: "Mono", fontSize: 20, letterSpacing: 2, color: "#9fbfab" }}>AI RESEARCH AGENT · STOCK TOKENS & MEMES · OUTLAWSCANNER.XYZ</div>
        </div>
      </Frame>
    ),
    { ...OG_SIZE, fonts: await fonts() },
  );
}

export type CardData = {
  title: string; sub: string; score: number; grade: keyof typeof COLOR; badge: string; bad: boolean;
  stats: [string, string][]; path: string;
};

export async function tokenCard(d: CardData) {
  const c = COLOR[d.grade];
  return new ImageResponse(
    (
      <Frame>
        <div style={{ display: "flex", alignItems: "center", marginTop: 56, gap: 40 }}>
          <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
            <div style={{ display: "flex", alignSelf: "flex-start", padding: "6px 14px", borderRadius: 8, fontFamily: "Mono", fontSize: 18, letterSpacing: 2, color: d.bad ? "#ff6b6b" : "#39ff88", border: `2px solid ${d.bad ? "rgba(255,77,77,.5)" : "rgba(57,255,136,.4)"}` }}>{d.badge}</div>
            <div style={{ display: "flex", fontFamily: "Serif", fontSize: d.title.length > 12 ? 92 : 128, lineHeight: 1, marginTop: 22, letterSpacing: -2 }}>{d.title}</div>
            <div style={{ display: "flex", fontSize: 28, color: "#aec2b6", marginTop: 10 }}>{d.sub.slice(0, 48)}</div>
          </div>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", width: 250, height: 250, borderRadius: 9999, border: `6px solid ${c}`, boxShadow: `0 0 80px ${c}55` }}>
            <div style={{ display: "flex", fontFamily: "Mono", fontSize: 108, lineHeight: 1, color: c }}>{String(d.score)}</div>
            <div style={{ display: "flex", fontFamily: "Mono", fontSize: 20, letterSpacing: 3, color: c, marginTop: 8 }}>{`${d.grade.toUpperCase()} RISK`}</div>
          </div>
        </div>
        <div style={{ display: "flex", marginTop: "auto", alignItems: "flex-end", gap: 48 }}>
          {d.stats.map(([k, v]) => (
            <div key={k} style={{ display: "flex", flexDirection: "column" }}>
              <div style={{ display: "flex", fontSize: 18, color: "#8a9b91" }}>{k}</div>
              <div style={{ display: "flex", fontFamily: "Mono", fontSize: 30, marginTop: 4 }}>{v}</div>
            </div>
          ))}
          <div style={{ display: "flex", marginLeft: "auto", fontFamily: "Mono", fontSize: 20, color: "#9fbfab" }}>{`outlawscanner.xyz${d.path}`}</div>
        </div>
      </Frame>
    ),
    { ...OG_SIZE, fonts: await fonts() },
  );
}

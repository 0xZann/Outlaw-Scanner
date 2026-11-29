/** Outlaw mark: a radar sweep. `tone="tile"` = blue tile with black radar; `tone="dark"` = blue radar, no tile. */
export default function Logo({ size = 34, tone = "tile" }: { size?: number; tone?: "tile" | "dark" }) {
  const tile = tone === "tile";
  const ink = tile ? "#05070d" : "#3b82f6";
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} aria-hidden focusable="false">
      {tile && (
        <>
          <defs>
            <linearGradient id={`logo-tile-${size}`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#3b82f6" />
              <stop offset="1" stopColor="#1d4ed8" />
            </linearGradient>
          </defs>
          <rect width="64" height="64" rx="16" fill={`url(#logo-tile-${size})`} />
        </>
      )}
      <g className="radar-sweep"><path d="M32 32 L32 10 A22 22 0 0 1 53 26 Z" fill={ink} fillOpacity={tile ? 0.9 : 0.55} /></g>
      <circle cx="32" cy="32" r="22" fill="none" stroke={ink} strokeWidth="4" />
      <circle cx="32" cy="32" r="12" fill="none" stroke={ink} strokeWidth="4" strokeOpacity=".6" />
      <circle className="radar-blip" cx="44" cy="20" r="3.5" fill="#bfdbfe" />
      <circle cx="32" cy="32" r="3.5" fill={ink} />
    </svg>
  );
}

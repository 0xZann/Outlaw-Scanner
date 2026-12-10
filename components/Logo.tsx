/**
 * Outlaw mark: "the breach". A hexagonal ring (a block, a contract) with one corner broken open,
 * a solid core inside, and a single fragment escaping through the gap.
 * `tone="tile"` sits on a dark tile; `tone="dark"` is the bare mark.
 */
export const MARK_RING =
  "M54.517 25 L54.517 45 L32 58 L9.483 45 L9.483 19 L32 6 L49.321 16 L39.794 21.5 L32 17 L19.01 24.5 L19.01 39.5 L32 47 L44.99 39.5 L44.99 30.5 Z";
export const MARK_CORE = "M32 25.5 L37.63 28.75 L37.63 35.25 L32 38.5 L26.37 35.25 L26.37 28.75 Z";
export const MARK_SHARD = "M57.2 9.6 L61.4 12 L61.4 16.8 L57.2 19.2 L53 16.8 L53 12 Z";

export default function Logo({ size = 34, tone = "tile" }: { size?: number; tone?: "tile" | "dark" }) {
  const id = `om-${tone}-${size}`;
  const tile = tone === "tile";
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} aria-hidden focusable="false" className="logo-mark">
      <defs>
        <linearGradient id={`${id}-r`} x1="10" y1="6" x2="54" y2="58" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#b5ffd2" />
          <stop offset=".45" stopColor="#1fd672" />
          <stop offset="1" stopColor="#078a42" />
        </linearGradient>
      </defs>
      {tile && <rect width="64" height="64" rx="14" fill="#08100b" />}
      {tile && <rect x=".5" y=".5" width="63" height="63" rx="13.5" fill="none" stroke="#ffffff" strokeOpacity=".08" />}
      <g transform={tile ? "translate(6.4 6.4) scale(.8)" : undefined}>
        <path d={MARK_RING} fill={`url(#${id}-r)`} />
        <path d={MARK_CORE} fill="#effff5" />
        <path d={MARK_SHARD} fill="#39ff88" className="logo-shard" />
      </g>
    </svg>
  );
}

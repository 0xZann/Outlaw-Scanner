/** Turns an on-chain image value into a safe https URL (ipfs:// goes through a public gateway). */
export function normaliseImage(v: unknown): string | undefined {
  if (typeof v !== "string") return undefined;
  const u = v.trim();
  if (!u || u.length > 2000) return undefined;
  if (u.startsWith("ipfs://")) return `${(typeof process !== "undefined" && process.env.IPFS_GATEWAY) || "https://ipfs.io/ipfs/"}${u.slice(7).replace(/^ipfs\//, "")}`;
  if (/^Qm[1-9A-HJ-NP-Za-km-z]{44}$|^bafy[a-z2-7]{50,}$/.test(u)) return `${(typeof process !== "undefined" && process.env.IPFS_GATEWAY) || "https://ipfs.io/ipfs/"}${u}`;
  if (u.startsWith("https://")) return u;
  if (u.startsWith("http://")) return "https://" + u.slice(7);
  return undefined;
}

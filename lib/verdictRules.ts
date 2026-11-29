import type { Report } from "./types.ts";

/** Free, instant verdict built from the report's facts. Used when no AI key is set or the AI is unavailable. */
export function ruleVerdict(r: Report, language = "English"): string {
  const id = /indonesian/i.test(language);
  const s = r.security;
  const pct = (n: number) => `${+n.toFixed(1)}%`;
  const parts: string[] = [];

  const open: Record<Report["grade"], [string, string]> = {
    Low: ["Low risk. No major red flags found.", "Risiko rendah. Nggak ada red flag besar."],
    Medium: ["Medium risk. A few things are worth knowing first.", "Risiko sedang. Ada beberapa hal yang perlu diperhatikan."],
    High: ["High risk. Several serious problems found.", "Risiko tinggi. Ada beberapa masalah serius."],
    Critical: ["Critical risk. Stay away unless you know exactly what you're doing.", "Risiko kritis. Mending jauhi kecuali lu paham betul risikonya."],
  };
  if (s.honeypot === true) {
    parts.push(id ? "Honeypot terdeteksi: simulasi jual gagal, kemungkinan besar token ini nggak bisa dijual." : "Honeypot detected: a simulated sell failed, so you likely can't sell this token.");
  } else {
    parts.push(open[r.grade][id ? 1 : 0]);
  }

  // what's good
  const good: string[] = [];
  if (s.honeypot === false && s.simulated) good.push(id ? "simulasi beli dan jual berhasil" : "a simulated buy and sell both went through");
  if (s.buyTax !== null && s.sellTax !== null && s.sellTax < 5 && s.buyTax < 5) good.push(id ? `pajak beli ${pct(s.buyTax)} / jual ${pct(s.sellTax)}` : `tax is ${pct(s.buyTax)} buy / ${pct(s.sellTax)} sell`);
  if (r.owner.renounced) good.push(id ? "ownership sudah di-renounce" : "ownership is renounced");
  if (r.liquidity.lockedPercent !== null && r.liquidity.lockedPercent >= 90) good.push(id ? `${Math.round(r.liquidity.lockedPercent)}% LP terkunci` : `${Math.round(r.liquidity.lockedPercent)}% of LP is locked`);
  if (s.openSource) good.push(id ? "kode kontrak terverifikasi" : "the contract is verified");
  if (good.length && s.honeypot !== true) {
    const list = good.slice(0, 3);
    const joined = list.length > 1 ? `${list.slice(0, -1).join(", ")}${id ? " dan " : " and "}${list[list.length - 1]}` : list[0];
    parts.push(`${id ? "Yang bagus" : "Good news"}: ${joined}.`);
  }

  // what's bad
  const bad = r.findings.filter((f) => (f.level === "critical" || f.level === "bad" || f.level === "warn") && f.id !== "honeypot").slice(0, 3);
  if (bad.length) {
    const items = bad.map((f) => (id ? idPhrase(f, r) : null) ?? `${f.title.toLowerCase()} (${f.detail.replace(/\.$/, "")})`);
    parts.push(`${id ? "Yang perlu diwaspadai" : "Watch out for"}: ${items.join("; ")}.`);
  }

  if (r.confidence !== "High") {
    parts.push(id ? "Sebagian data nggak tersedia, jadi skor ini kurang pasti." : "Some data sources didn't respond, so this score is less certain.");
  }
  parts.push(id ? "Ini scan otomatis, bukan saran finansial." : "This is an automated scan, not financial advice.");
  return parts.join(" ");
}

/** Indonesian wording for the most common findings. */
function idPhrase(f: Report["findings"][number], r: Report): string | null {
  const s = r.security;
  const p = (n: number | null) => (n === null ? "?" : `${+n.toFixed(1)}%`);
  switch (f.id) {
    case "selltax": return `pajak jual ${p(s.sellTax)}`;
    case "buytax": return `pajak beli ${p(s.buyTax)}`;
    case "sellall": return "holder nggak bisa jual semua saldonya";
    case "cannotbuy": return "token lagi nggak bisa dibeli";
    case "taxmod": return "owner bisa naikin pajak kapan aja";
    case "personaltax": return "owner bisa set pajak beda buat wallet tertentu";
    case "pause": return "trading bisa di-pause owner";
    case "blacklist": return "ada fitur blacklist wallet";
    case "cooldown": return "ada jeda wajib antar transaksi";
    case "antiwhale": return "batas transaksi/wallet bisa diubah owner";
    case "source": return "kode kontrak nggak diverifikasi (isinya nggak bisa dicek)";
    case "proxy": return "kontrak proxy, logikanya bisa diganti nanti";
    case "balance": return "owner bisa ngubah saldo holder";
    case "selfdestruct": return "kontrak bisa dihancurkan (self-destruct)";
    case "external": return "kontrak manggil kontrak lain";
    case "mint": return "ada fungsi mint, supply bisa ditambah";
    case "hidden": return "ada owner tersembunyi";
    case "takeback": return "ownership bisa diambil balik";
    case "owner": return "owner masih aktif";
    case "liq": return r.liquidity.usd === 0 ? "nggak ada likuiditas" : `likuiditas tipis (sekitar $${Math.round(r.liquidity.usd ?? 0).toLocaleString("en-US")})`;
    case "lplock": return `LP yang terkunci cuma ${Math.round(r.liquidity.lockedPercent ?? 0)}%`;
    case "top10": return `10 wallet teratas pegang ${p(r.stats.top10Percent)}`;
    case "creator": return `deployer masih pegang ${p(r.creator.percent)}`;
    case "count": return `holder baru ${r.stats.holders}`;
    case "age": return "token masih baru banget diluncurkan";
    case "airdrop": return "ditandai sebagai scam airdrop";
    case "fake": return "ditandai sebagai token palsu/tiruan";
    case "coverage": return "sebagian sumber data nggak merespons";
    default: return null;
  }
}

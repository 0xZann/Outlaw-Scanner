import type { MetadataRoute } from "next";
import { STOCKS } from "@/lib/robinhoodData.ts";

const SITE = process.env.SITE_URL || "https://outlawscanner.xyz";

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  const pages: [string, number, MetadataRoute.Sitemap[number]["changeFrequency"]][] = [
    ["", 1, "hourly"], ["/trending", 0.9, "hourly"], ["/stocks", 0.9, "daily"], ["/fakes", 0.9, "hourly"],
    ["/new", 0.8, "hourly"], ["/methodology", 0.6, "monthly"], ["/faq", 0.6, "monthly"],
  ];
  return [
    ...pages.map(([path, priority, changeFrequency]) => ({ url: `${SITE}${path}`, lastModified: now, changeFrequency, priority })),
    ...STOCKS.map((s) => ({ url: `${SITE}/scan/${s.ticker}`, lastModified: now, changeFrequency: "daily" as const, priority: 0.8 })),
  ];
}

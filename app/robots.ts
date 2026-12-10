import type { MetadataRoute } from "next";

const SITE = process.env.SITE_URL || "https://outlawscanner.xyz";

export default function robots(): MetadataRoute.Robots {
  return { rules: [{ userAgent: "*", allow: "/", disallow: ["/api/", "/watchlist"] }], sitemap: `${SITE}/sitemap.xml`, host: SITE };
}

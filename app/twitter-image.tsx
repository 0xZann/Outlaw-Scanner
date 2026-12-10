import { OG_SIZE, siteCard } from "@/lib/og";

export const runtime = "nodejs";
export const alt = "Outlaw: scan it before you ape it. Token intelligence for Robinhood Chain.";
export const size = OG_SIZE;
export const contentType = "image/png";

export default function TwitterImage() {
  return siteCard();
}

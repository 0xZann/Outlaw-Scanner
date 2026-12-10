"use client";
import { useEffect } from "react";
export function usePageTitle(title: string) {
  useEffect(() => { document.title = title ? `${title} · Outlaw` : "Outlaw: token intelligence for Robinhood Chain"; }, [title]);
}

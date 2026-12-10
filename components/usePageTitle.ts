"use client";
import { useEffect } from "react";
export function usePageTitle(title: string) {
  useEffect(() => { document.title = title ? `${title} · Outlaw` : "Outlaw - Token Intelligence for Robinhood Chain"; }, [title]);
}

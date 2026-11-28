"use client";

import { useEffect } from "react";

/**
 * Removes `?previewToken` from the browser URL after initial hydration so
 * signed preview tokens do not remain in browser history, screenshots, or Referer headers.
 */
export function DraftPreviewTokenScrubber() {
  useEffect(() => {
    if (typeof window === "undefined") return;
    const url = new URL(window.location.href);
    if (!url.searchParams.has("previewToken")) return;
    url.searchParams.delete("previewToken");
    const nextUrl = `${url.pathname}${url.search}${url.hash}`;
    window.history.replaceState(window.history.state, "", nextUrl);
  }, []);

  return null;
}

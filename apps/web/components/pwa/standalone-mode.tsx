"use client";

import { useEffect } from "react";
import { isStandalonePwa } from "@/lib/standalone";

/**
 * Marks the document as a standalone PWA so website-only chrome can be hidden
 * via CSS. The `display-mode` media query already handles most browsers; this
 * covers iOS Safari's `navigator.standalone` fallback.
 */
export function StandaloneMode() {
  useEffect(() => {
    if (!isStandalonePwa()) return;
    document.documentElement.classList.add("pwa-standalone");
    return () => document.documentElement.classList.remove("pwa-standalone");
  }, []);

  return null;
}

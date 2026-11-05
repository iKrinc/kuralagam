"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

/**
 * Focus management on client-side navigation (CLAUDE.md §15): move focus to <main> so keyboard and
 * screen-reader users start at the new content. Next.js announces the new page title itself.
 * Skipped on first load and when the user is navigating kurals with the arrow keys.
 */
export function RouteAnnouncer() {
  const pathname = usePathname();
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (document.activeElement?.closest("[data-keep-focus]")) return;
    document.getElementById("main")?.focus({ preventScroll: true });
  }, [pathname]);
  return null;
}

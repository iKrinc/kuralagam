"use client";

import { useSyncExternalStore } from "react";
import { useT } from "@/lib/i18n/use-t";

function subscribe(onChange: () => void) {
  window.addEventListener("online", onChange);
  window.addEventListener("offline", onChange);
  return () => {
    window.removeEventListener("online", onChange);
    window.removeEventListener("offline", onChange);
  };
}

export function useOnline(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => navigator.onLine,
    () => true,
  );
}

export function OfflineBanner() {
  const online = useOnline();
  const { t } = useT();
  if (online) return null;
  return (
    <p role="status" className="border-b border-line bg-blush px-4 py-2 text-center text-ink">
      {t("offline.banner")}
    </p>
  );
}

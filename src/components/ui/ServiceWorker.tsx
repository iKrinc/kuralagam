"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

const supported = () => process.env.NODE_ENV === "production" && "serviceWorker" in navigator;

async function isKilled(): Promise<boolean> {
  try {
    const res = await fetch("/sw-kill.json", { cache: "no-store" });
    return res.ok && ((await res.json()) as { kill?: unknown }).kill === true;
  } catch {
    return false;
  }
}

/** Registers the worker, or with the kill switch on (docs/DEPLOY.md) removes it and its caches. */
async function start(): Promise<void> {
  if (!(await isKilled())) {
    await navigator.serviceWorker.register("/sw.js", { scope: "/" });
    return;
  }
  const registrations = await navigator.serviceWorker.getRegistrations();
  await Promise.all(registrations.map((r) => r.unregister()));
  const keys = await caches.keys();
  await Promise.all(keys.filter((k) => k.startsWith("kuralagam-")).map((k) => caches.delete(k)));
}

/** Offline support in production builds; failure simply means the app works online only. */
export function ServiceWorker() {
  const pathname = usePathname();
  useEffect(() => {
    if (supported()) start().catch(() => undefined);
  }, []);
  // Tell the worker which page is open, so pages reached through links also work offline.
  useEffect(() => {
    if (!supported()) return;
    navigator.serviceWorker.ready
      .then((r) => r.active?.postMessage({ type: "visited", path: window.location.pathname }))
      .catch(() => undefined);
  }, [pathname]);
  return null;
}

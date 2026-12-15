"use client";

import { z } from "@/lib/zod-mini";
import { createPersistentStore } from "@/lib/storage/persistent";

/**
 * Languages whose voice failed on first use (CLAUDE.md §8.2): remembered for 7 days so the controls
 * stay hidden, cleared by any later successful speak.
 */
export const UNAVAILABLE_TTL_MS = 7 * 24 * 60 * 60 * 1000;

const Schema = z.catch(z.record(z.string().check(z.maxLength(16)), z.number()), {});
export const unavailableStore = createPersistentStore<Record<string, number>>(
  "audio-unavailable",
  Schema,
  {},
  2 * 1024,
);

export function isMarkedUnavailable(lang: string, now = Date.now()): boolean {
  const at = unavailableStore.get()[lang];
  return typeof at === "number" && now - at < UNAVAILABLE_TTL_MS;
}

export function markUnavailable(lang: string): void {
  unavailableStore.set((prev) => ({ ...prev, [lang]: Date.now() }));
}

export function clearUnavailable(lang: string): void {
  if (!(lang in unavailableStore.get())) return;
  unavailableStore.set((prev) => {
    const next = { ...prev };
    delete next[lang];
    return next;
  });
}

"use client";

import { z } from "@/lib/zod-mini";
import { CHAPTER_COUNT, KURAL_COUNT } from "@/lib/data/constants";
import { createPersistentStore, useStore } from "./persistent";

/** Per-chapter study progress: kural numbers the learner marked "I knew it". Local only. */
const Schema = z.catch(
  z.record(
    z.string().check(z.regex(/^\d{1,3}$/u)),
    z.array(z.number().check(z.int(), z.minimum(1), z.maximum(KURAL_COUNT))).check(z.maxLength(10)),
  ),
  {},
);
export const progressStore = createPersistentStore<Record<string, number[]>>(
  "study-progress",
  Schema,
  {},
  32 * 1024,
);
const EMPTY: Record<string, number[]> = {};

export function useProgress(): Record<string, number[]> {
  return useStore(progressStore, EMPTY);
}

export function markKnown(chapter: number, n: number, known: boolean): void {
  if (chapter < 1 || chapter > CHAPTER_COUNT) return;
  progressStore.set((prev) => {
    const list = new Set(prev[String(chapter)] ?? []);
    if (known) list.add(n);
    else list.delete(n);
    return { ...prev, [String(chapter)]: [...list] };
  });
}

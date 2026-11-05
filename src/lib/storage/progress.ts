"use client";

import { z } from "zod";
import { CHAPTER_COUNT, KURAL_COUNT } from "@/lib/data/schema";
import { createPersistentStore, useStore } from "./persistent";

/** Per-chapter study progress: kural numbers the learner marked "I knew it". Local only. */
const Schema = z
  .record(z.string().regex(/^\d{1,3}$/u), z.array(z.number().int().min(1).max(KURAL_COUNT)).max(10))
  .catch({});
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

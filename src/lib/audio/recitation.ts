"use client";

import { KURAL_COUNT } from "@/lib/data/constants";
import { z } from "@/lib/zod-mini";

// The index of verified human Tamil recitations (LibriVox, public domain), written by
// scripts/audio-apply.ts. Shared by the recitation button and the Echo craft.

const IndexSchema = z.object({
  reader: z.string().check(z.maxLength(80)),
  license: z.string().check(z.maxLength(80)),
  url: z.string().check(z.regex(/^https:\/\/[^\s]{1,200}$/u)),
  kurals: z.array(z.number().check(z.int(), z.minimum(1), z.maximum(KURAL_COUNT))),
});
export type RecitationIndex = { reader: string; license: string; url: string; kurals: number[] };

let indexPromise: Promise<RecitationIndex | null> | null = null;
export function loadRecitationIndex(): Promise<RecitationIndex | null> {
  indexPromise ??= fetch("/audio/ta.json")
    .then((r) => (r.ok ? r.json() : null))
    .then((j: unknown) => {
      const parsed = IndexSchema.safeParse(j);
      return parsed.success ? parsed.data : null;
    })
    .catch(() => null);
  return indexPromise;
}

export const canPlayOpus = (): boolean =>
  typeof Audio !== "undefined" && new Audio().canPlayType('audio/ogg; codecs="opus"') !== "";

export const clipUrl = (n: number): string => `/audio/ta/${n}.opus`;

/** Kurals with a verified clip this browser can play (empty when it cannot play Opus). */
export async function playableClips(): Promise<Set<number>> {
  if (!canPlayOpus()) return new Set();
  const idx = await loadRecitationIndex();
  return new Set(idx?.kurals ?? []);
}

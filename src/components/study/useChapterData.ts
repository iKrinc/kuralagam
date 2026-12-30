"use client";

import { useEffect, useState } from "react";
import { loadChapterKurals, loadMeanings } from "@/lib/data/client";
import type { Kural, Meaning } from "@/lib/data/schema";

export type ChapterData = { kurals: Kural[]; meanings: Map<number, Meaning> };

/** Tamil + meaning (primary language, falling back to English) for one chapter. */
export function useChapterData(
  chapter: number,
  lang: string,
): { data: ChapterData | null; failed: boolean; retry: () => void } {
  const [attempt, setAttempt] = useState(0);
  const key = `${chapter}:${lang}:${attempt}`;
  // null value = the Tamil text could not be loaded.
  const [result, setResult] = useState<{ key: string; value: ChapterData | null } | null>(null);
  useEffect(() => {
    let live = true;
    Promise.all([
      loadChapterKurals(chapter),
      loadMeanings(lang, chapter).catch(() => null),
      loadMeanings("en", chapter).catch(() => null),
    ])
      .then(([kurals, primary, english]) => {
        const meanings = new Map((primary ?? english ?? []).map((m) => [m.n, m]));
        if (live) setResult({ key, value: { kurals, meanings } });
      })
      .catch(() => live && setResult({ key, value: null }));
    return () => {
      live = false;
    };
  }, [chapter, lang, key]);
  const current = result?.key === key ? result : null;
  return {
    data: current?.value ?? null,
    failed: current?.value === null,
    retry: () => setAttempt((n) => n + 1),
  };
}

/** Deterministic pseudo-random choice so a card's hidden word is stable across re-renders. */
export function pickIndex(seed: number, length: number): number {
  return length === 0 ? 0 : Math.abs((seed * 2654435761) % 2 ** 32) % length;
}

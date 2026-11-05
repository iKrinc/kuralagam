"use client";

import { useEffect, useState } from "react";
import { loadMeanings } from "@/lib/data/client";
import type { Kural, Meaning } from "@/lib/data/schema";
import { loadChapterKurals } from "@/lib/search/client";

export type ChapterData = { kurals: Kural[]; meanings: Map<number, Meaning> };

/** Tamil + meaning (primary language, falling back to English) for one chapter. */
export function useChapterData(chapter: number, lang: string): ChapterData | null {
  const key = `${chapter}:${lang}`;
  const [data, setData] = useState<{ key: string; value: ChapterData } | null>(null);
  useEffect(() => {
    let live = true;
    Promise.all([
      loadChapterKurals(chapter),
      loadMeanings(lang, chapter).catch(() => null),
      loadMeanings("en", chapter).catch(() => null),
    ])
      .then(([kurals, primary, english]) => {
        if (!live) return;
        const meanings = new Map((primary ?? english ?? []).map((m) => [m.n, m]));
        setData({ key, value: { kurals, meanings } });
      })
      .catch(() => undefined);
    return () => {
      live = false;
    };
  }, [chapter, lang, key]);
  return data?.key === key ? data.value : null;
}

/** Deterministic pseudo-random choice so a card's hidden word is stable across re-renders. */
export function pickIndex(seed: number, length: number): number {
  return length === 0 ? 0 : Math.abs((seed * 2654435761) % 2 ** 32) % length;
}

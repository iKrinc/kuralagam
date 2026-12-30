"use client";

import { useEffect, useState } from "react";
import { loadMeanings } from "./client";
import { chapterOf } from "./constants";
import { meaningLang } from "./meaning";
import type { Meaning } from "./schema";
import { useMeaningLanguages } from "./use-meaning-languages";

export type ShownMeaning = Meaning & { lang: string };

/**
 * The meaning the reader sees first on a kural page (their main language, else English), for
 * "Read all", copy and image export. Null while it loads.
 */
export function useShownMeaning(n: number, english: Meaning | undefined): ShownMeaning | null {
  const [lang = "en"] = useMeaningLanguages();
  const key = `${lang}:${n}`;
  const [loaded, setLoaded] = useState<{ key: string; meaning: Meaning | undefined } | null>(null);
  const needsLoad = lang !== "en" || !english;

  useEffect(() => {
    if (!needsLoad) return;
    let live = true;
    loadMeanings(lang, chapterOf(n))
      .catch(() => null)
      .then((list) => live && setLoaded({ key, meaning: list?.find((m) => m.n === n) }));
    return () => {
      live = false;
    };
  }, [key, lang, n, needsLoad]);

  if (needsLoad && loaded?.key !== key) return null;
  const meaning = (needsLoad ? loaded?.meaning : undefined) ?? english;
  return meaning ? { ...meaning, lang: meaningLang(meaning, lang) } : null;
}

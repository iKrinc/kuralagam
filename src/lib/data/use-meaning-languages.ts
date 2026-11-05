"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { DEFAULT_LANGUAGE, isLanguageCode, pickDefaultLanguage } from "@/lib/languages";
import { usePrefs } from "@/lib/storage/prefs";
import { loadMeaningIndex } from "./client";

export type MeaningIndex = Record<string, { chapters: number[] }>;

/** Languages that have meaning data, loaded once. */
export function useMeaningIndex(): MeaningIndex | null {
  const [index, setIndex] = useState<MeaningIndex | null>(null);
  useEffect(() => {
    let live = true;
    loadMeaningIndex()
      .then((i) => live && setIndex(i ?? {}))
      .catch(() => live && setIndex({}));
    return () => {
      live = false;
    };
  }, []);
  return index;
}

const subscribeNoop = () => () => undefined;

/** `?lang=` from the URL, validated against the registry (CLAUDE.md §10). Invalid values are ignored. */
function useQueryLang(): string | null {
  return useSyncExternalStore(
    subscribeNoop,
    () => {
      const raw = new URLSearchParams(window.location.search).get("lang");
      return raw && isLanguageCode(raw) ? raw : null;
    },
    () => null,
  );
}

const SERVER_LANGS = [DEFAULT_LANGUAGE];

/**
 * Meaning languages to show, primary first: `?lang=` wins for this visit, then the saved choice,
 * then the first navigator language that has data, then English.
 */
export function useMeaningLanguages(): string[] {
  const { langs } = usePrefs();
  const queryLang = useQueryLang();
  const index = useMeaningIndex();
  const hydrated = useSyncExternalStore(
    subscribeNoop,
    () => true,
    () => false,
  );
  if (!hydrated) return SERVER_LANGS;
  if (queryLang) return [queryLang, ...langs.filter((l) => l !== queryLang)].slice(0, 3);
  if (langs.length) return langs;
  if (!index) return SERVER_LANGS;
  return [pickDefaultLanguage(navigator.languages ?? [], new Set(Object.keys(index)))];
}

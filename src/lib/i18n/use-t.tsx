"use client";

import { usePrefs } from "@/lib/storage/prefs";
import { translate, type MessageKey } from "./strings";

export type Translate = (key: MessageKey, vars?: Record<string, string | number>) => string;

/** UI-language aware translator. Pre-rendered HTML is English; the stored UI language applies after hydration. */
export function useT(): { t: Translate; lang: string } {
  const { uiLang } = usePrefs();
  return { t: (key, vars) => translate(uiLang, key, vars), lang: uiLang };
}

/** Lets server components render translatable text. */
export function Msg({ k, vars }: { k: MessageKey; vars?: Record<string, string | number> }) {
  const { t, lang } = useT();
  return <span lang={lang}>{t(k, vars)}</span>;
}

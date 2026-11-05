"use client";

import { z } from "zod";
import { MAX_SIDE_BY_SIDE, isLanguageCode } from "@/lib/languages";
import { createPersistentStore, useStore } from "./persistent";

export const THEMES = ["light", "sepia", "dusk"] as const;
export type Theme = (typeof THEMES)[number];
export const UI_LANGS = ["en", "ta"] as const;
export type UiLang = (typeof UI_LANGS)[number];
export const RATES = [0.75, 1, 1.25] as const;

const PrefsSchema = z.object({
  theme: z.enum(THEMES).catch("light"),
  uiLang: z.enum(UI_LANGS).catch("en"),
  /** Meaning languages, first is primary; empty means "not chosen yet" (use the navigator default). */
  langs: z
    .array(z.string())
    .catch([])
    .transform((l) => [...new Set(l.filter(isLanguageCode))].slice(0, MAX_SIDE_BY_SIDE)),
  translit: z.boolean().catch(true),
  experimental: z.boolean().catch(false),
  rate: z
    .number()
    .catch(1)
    .transform((r) => ((RATES as readonly number[]).includes(r) ? r : 1)),
});
export type Prefs = z.infer<typeof PrefsSchema>;

export const DEFAULT_PREFS: Prefs = {
  theme: "light",
  uiLang: "en",
  langs: [],
  translit: true,
  experimental: false,
  rate: 1,
};

export const prefsStore = createPersistentStore<Prefs>(
  "prefs",
  PrefsSchema,
  DEFAULT_PREFS,
  4 * 1024,
);

export function usePrefs(): Prefs {
  return useStore(prefsStore, DEFAULT_PREFS);
}

export function updatePrefs(patch: Partial<Prefs>): void {
  prefsStore.set((prev) => ({ ...prev, ...patch }));
}

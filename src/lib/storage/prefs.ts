"use client";

import { z, type Output } from "@/lib/zod-mini";
import { MAX_SIDE_BY_SIDE, isLanguageCode } from "@/lib/languages";
import { createPersistentStore, useStore } from "./persistent";

export const THEMES = ["light", "sepia", "dusk"] as const;
export type Theme = (typeof THEMES)[number];
export const UI_LANGS = ["en", "ta"] as const;
export type UiLang = (typeof UI_LANGS)[number];
export const RATES = [0.75, 1, 1.25] as const;

const PrefsSchema = z.object({
  theme: z.catch(z.enum(THEMES), "light"),
  uiLang: z.catch(z.enum(UI_LANGS), "en"),
  /** Meaning languages, first is primary; empty means "not chosen yet" (use the navigator default). */
  langs: z.pipe(
    z.catch(z.array(z.string()), []),
    z.transform((l: string[]) => [...new Set(l.filter(isLanguageCode))].slice(0, MAX_SIDE_BY_SIDE)),
  ),
  translit: z.catch(z.boolean(), true),
  experimental: z.catch(z.boolean(), false),
  sound: z.catch(z.boolean(), true),
  /** Voices that send the text to the browser maker's servers: off unless the reader allows them. */
  onlineVoices: z.catch(z.boolean(), false),
  /** Show the couplet also in another script (letter-for-letter Tamil). */
  script: z.catch(z.enum(["none", "deva", "telu", "knda", "mlym", "latn"]), "none"),
  rate: z.pipe(
    z.catch(z.number(), 1),
    z.transform((r: number) => ((RATES as readonly number[]).includes(r) ? r : 1)),
  ),
});
export type Prefs = Output<typeof PrefsSchema>;

export const DEFAULT_PREFS: Prefs = {
  theme: "light",
  uiLang: "en",
  langs: [],
  translit: true,
  experimental: false,
  sound: true,
  onlineVoices: false,
  script: "none",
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

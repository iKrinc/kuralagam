import type { Meaning } from "./schema";

/** The language a meaning is really in: the only fallback is the English plain meaning. */
export const meaningLang = (m: Meaning, wanted: string): string =>
  m.src.endsWith("-en") ? "en" : wanted;

/**
 * Whether a meaning was written with AI. Every source of ours is named "kuralagam-…"; a unit test
 * holds that rule against data/meanings/sources.json, so pages need not load the source list.
 */
export const isAiMeaning = (m: Pick<Meaning, "src">): boolean => m.src.startsWith("kuralagam-");

import type { Kural } from "@/lib/data/schema";
import { words } from "@/lib/data/text";
import type { Item, Job } from "./controller";
import { chunkText, prepareForSpeech } from "./text";

export const LINE_GAP_MS = 400;
export const WORD_GAP_MS = 350;

/** Whole kural: line 1, ~400 ms pause, line 2 (CLAUDE.md §8.1). */
export function kuralItems(k: Kural): Item[] {
  return [
    {
      text: prepareForSpeech(k.l1),
      lang: "ta",
      gapAfterMs: LINE_GAP_MS,
      highlight: { line: 0, word: null },
    },
    { text: prepareForSpeech(k.l2), lang: "ta", highlight: { line: 1, word: null } },
  ];
}

/** Word by word: each word its own utterance, highlighted deterministically. */
export function wordItems(k: Kural): Item[] {
  return [k.l1, k.l2].flatMap((line, li) =>
    words(line).map((w, wi) => ({
      text: prepareForSpeech(w),
      lang: "ta",
      gapAfterMs: WORD_GAP_MS,
      highlight: { line: li, word: wi },
    })),
  );
}

export function meaningItems(text: string, lang: string): Item[] {
  return chunkText(text, lang).map((c) => ({ text: c, lang, gapAfterMs: 120 }));
}

export const jobs = {
  kural: (k: Kural): Job => ({ id: `kural-${k.n}`, label: `kural ${k.n}`, items: kuralItems(k) }),
  words: (k: Kural): Job => ({ id: `words-${k.n}`, label: `kural ${k.n}`, items: wordItems(k) }),
  word: (k: Kural, word: string, line: number, index: number): Job => ({
    id: `word-${k.n}-${line}-${index}`,
    label: word,
    items: [{ text: prepareForSpeech(word), lang: "ta", highlight: { line, word: index } }],
  }),
  meaning: (n: number, text: string, lang: string): Job => ({
    id: `meaning-${n}-${lang}`,
    label: `meaning ${n}`,
    items: meaningItems(text, lang),
  }),
  all: (k: Kural, meaning: { text: string; lang: string } | null): Job => ({
    id: `all-${k.n}`,
    label: `kural ${k.n}`,
    items: [
      ...kuralItems(k).map((i, idx) => (idx === 1 ? { ...i, gapAfterMs: 700 } : i)),
      ...(meaning ? meaningItems(meaning.text, meaning.lang) : []),
    ],
  }),
};

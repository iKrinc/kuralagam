// Parsers for the untrusted raw sources: pure functions over strings, nothing is evaluated.
import { KURAL_COUNT } from "../../src/lib/data/schema";
import { STRAY_ZERO_WIDTH } from "../../src/lib/data/text";

export type Couplet = [string, string];

/**
 * Normalise for comparison: NFC, drop zero-width/word-joiner marks and the trailing verse
 * number and full stop, collapse whitespace. The letters themselves are never changed.
 */
export function normaliseLine(s: string): string {
  return s
    .normalize("NFC")
    .replace(STRAY_ZERO_WIDTH, "")
    .replace(/\s*\d+\s*$/u, "")
    .replace(/\s+/gu, " ")
    .trim()
    .replace(/\.$/u, "")
    .trim();
}

export function htmlToLines(html: string): string[] {
  return html
    .replace(/<style[\s\S]*?<\/style>/giu, "")
    .replace(/<(br|\/p|\/div|\/h\d|\/li|\/tr)\b[^>]*>/giu, "\n")
    .replace(/<[^>]+>/gu, "")
    .replace(/&nbsp;|&#160;/gu, " ")
    .replace(/&#(8288|8203|32);/gu, " ")
    .replace(/&[a-z]+;/giu, " ")
    .split("\n")
    .map((l) => l.replace(/\s+/gu, " ").trim())
    .filter(Boolean);
}

const hasTamil = (s: string) => /\p{Script=Tamil}/u.test(s);
const endsWithNumber = (s: string) => /\d+$/u.test(s);

/**
 * Couplets in document order: the two Tamil lines immediately before a verse number, where the
 * number either ends line 2 or stands on its own line. Headings ("1.1.1 …") never qualify as
 * line 2 because they start with a digit.
 */
export function extractCouplets(lines: string[]): Couplet[] {
  const couplets: Couplet[] = [];
  let buffer: string[] = [];
  for (const line of lines) {
    const tamil = hasTamil(line) && !/^\d/u.test(line);
    if (endsWithNumber(line)) {
      if (tamil) buffer.push(line);
      if (buffer.length >= 2)
        couplets.push([normaliseLine(buffer.at(-2)!), normaliseLine(buffer.at(-1)!)]);
      buffer = [];
    } else if (tamil) {
      buffer.push(line);
    } else {
      buffer = [];
    }
  }
  return couplets;
}

/** Project Madurai: all 1,330 couplets in order. */
export function parseProjectMadurai(html: string): Map<number, Couplet> {
  const couplets = extractCouplets(htmlToLines(html)).slice(0, KURAL_COUNT);
  return new Map(couplets.map((c, i) => [i + 1, c]));
}

/**
 * Wikisource chapter page: ten couplets. Printed chapter and verse numbers have typos, so
 * callers align pages to chapters by content.
 */
export function parseWikisourceChapter(html: string): Couplet[] {
  return extractCouplets(htmlToLines(html)).slice(0, 10);
}

/** Comparison key for chapter titles: Tamil letters only. */
export const titleKey = (s: string): string =>
  s.normalize("NFC").replace(/[^\p{Script=Tamil}]/gu, "");

export type Reading = { id: string; text: string | undefined };

export type Vote = {
  text: string;
  agreed: string[];
  basis: "exact" | "letters" | "tie-breaker" | "single";
};

/**
 * Two-level majority vote (CLAUDE.md §6.2). First on the letters (spaces ignored), so a pure
 * word-spacing difference cannot outvote two sources that agree on every letter; then, inside the
 * winning group, on exact spacing, falling back to `spacingPreference` order. With no letter
 * majority the tie-breaker's reading wins (callers may apply reviewed overrides on top).
 */
export function majority(
  readings: Reading[],
  tieBreaker: string,
  spacingPreference: string[],
): Vote | null {
  const present = readings.filter((r): r is { id: string; text: string } => !!r.text);
  if (present.length === 0) return null;
  if (present.length === 1)
    return { text: present[0]!.text, agreed: [present[0]!.id], basis: "single" };

  const byLetters = new Map<string, { id: string; text: string }[]>();
  for (const r of present) {
    const key = titleKey(r.text);
    byLetters.set(key, [...(byLetters.get(key) ?? []), r]);
  }
  const top = [...byLetters.values()].sort((a, b) => b.length - a.length)[0]!;
  if (top.length >= 2) {
    const ids = top.map((r) => r.id);
    const exact = new Map<string, string[]>();
    for (const r of top) exact.set(r.text, [...(exact.get(r.text) ?? []), r.id]);
    const [text, exactIds] = [...exact.entries()].sort((a, b) => b[1].length - a[1].length)[0]!;
    if (exactIds.length >= 2) return { text, agreed: ids, basis: "exact" };
    const preferred =
      spacingPreference.map((id) => top.find((r) => r.id === id)).find(Boolean) ?? top[0]!;
    return { text: preferred.text, agreed: ids, basis: "letters" };
  }
  const tb = present.find((r) => r.id === tieBreaker) ?? present[0]!;
  return { text: tb.text, agreed: [tb.id], basis: "tie-breaker" };
}

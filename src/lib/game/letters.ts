/** Tamil vowel signs, virama and length mark: they belong to the letter before them. */
const MARK = /[\u0BBE-\u0BCD\u0BD7]/u;

/**
 * The first letter of a Tamil word as the reader sees it: the first base character plus any
 * vowel sign or pulli on it (கு, கொ, க்). Used by the First letters craft.
 */
export function firstLetter(word: string): string {
  const chars = [...word];
  let out = chars[0] ?? "";
  for (let i = 1; i < chars.length && MARK.test(chars[i]!); i++) out += chars[i];
  return out;
}

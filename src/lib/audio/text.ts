/** Text prepared for speech (CLAUDE.md §8.3): NFC, no markup, no decorative symbols, collapsed whitespace. */
export function prepareForSpeech(text: string): string {
  return text
    .normalize("NFC")
    .replace(/<[^>]*>/gu, " ")
    .replace(/[\p{So}\p{Sk}*_~`#|•·]+/gu, " ")
    .replace(/\s+/gu, " ")
    .trim();
}

export const MAX_CHUNK = 160;

function segmentSentences(text: string, lang: string): string[] {
  if (typeof Intl !== "undefined" && "Segmenter" in Intl) {
    const seg = new Intl.Segmenter(lang, { granularity: "sentence" });
    return [...seg.segment(text)].map((s) => s.segment);
  }
  return text.split(/(?<=[.!?。！？।॥؟])\s*/u);
}

function splitLong(piece: string, lang: string, max: number): string[] {
  // Clause boundaries first, then words (Intl.Segmenter handles languages without spaces).
  const clauses = piece.split(/(?<=[,;:،、，；：])\s*/u);
  const out: string[] = [];
  for (const clause of clauses) {
    if (clause.length <= max) {
      out.push(clause);
      continue;
    }
    const words =
      typeof Intl !== "undefined" && "Segmenter" in Intl
        ? [...new Intl.Segmenter(lang, { granularity: "word" }).segment(clause)].map(
            (s) => s.segment,
          )
        : clause.split(/(?<=\s)/u);
    let buf = "";
    for (const w of words) {
      if ((buf + w).length > max && buf) {
        out.push(buf);
        buf = "";
      }
      buf += w;
    }
    if (buf) out.push(buf);
  }
  return out;
}

/**
 * Splits text into chunks of at most `max` characters at sentence, then clause, then word
 * boundaries, packing small sentences together. Chrome cuts utterances after ~15 s, so long text
 * must be chained.
 */
export function chunkText(text: string, lang: string, max = MAX_CHUNK): string[] {
  const clean = prepareForSpeech(text);
  if (!clean) return [];
  const chunks: string[] = [];
  let buf = "";
  for (const sentence of segmentSentences(clean, lang).flatMap((s) =>
    s.length > max ? splitLong(s, lang, max) : [s],
  )) {
    if ((buf + sentence).length > max && buf) {
      chunks.push(buf.trim());
      buf = "";
    }
    buf += sentence;
  }
  if (buf.trim()) chunks.push(buf.trim());
  return chunks;
}

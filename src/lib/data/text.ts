// Text-safety checks shared by the build-time validator and runtime parsing (CLAUDE.md §6.6).

type Range = number | [number, number];

/** Builds a regex character class from code points, so no invisible characters appear in source. */
function charClass(ranges: Range[]): string {
  const hex = (n: number) => "\\" + "u{" + n.toString(16) + "}";
  return ranges.map((r) => (Array.isArray(r) ? `${hex(r[0])}-${hex(r[1])}` : hex(r))).join("");
}

const ZWNJ_ZWJ: Range[] = [0x200c, 0x200d];

/** Bidi embedding/override (U+202A–202E) and isolate (U+2066–2069) controls. */
const BIDI = new RegExp(
  `[${charClass([
    [0x202a, 0x202e],
    [0x2066, 0x2069],
  ])}]`,
  "u",
);
/** C0/C1 control characters, including tab and newline: text fields are single runs of text. */
const CONTROL = new RegExp(
  `[${charClass([
    [0x00, 0x1f],
    [0x7f, 0x9f],
  ])}]`,
  "u",
);
/** Invisible/format characters, except ZWNJ (U+200C) and ZWJ (U+200D), which Indic and Persian need. */
const INVISIBLE = new RegExp(
  `[${charClass([
    0xad,
    0x34f,
    0x61c,
    0x115f,
    0x1160,
    0x17b4,
    0x17b5,
    [0x180b, 0x180f],
    0x200b,
    0x200e,
    0x200f,
    [0x2028, 0x2029],
    0x202f,
    [0x205f, 0x2064],
    [0x206a, 0x206f],
    0x3164,
    [0xfe00, 0xfe0f],
    0xfeff,
    0xffa0,
    [0xfff9, 0xfffb],
  ])}]`,
  "u",
);
/** Zero-width characters that sources sometimes leave behind; stripped before comparison. */
export const STRAY_ZERO_WIDTH = new RegExp(`[${charClass([0x200b, 0x2060, 0xfeff])}]`, "gu");
const HTML_TAG = /<\/?[a-z!][^>]*>/iu;
const HTML_ENTITY = /&(#\d+|#x[0-9a-f]+|[a-z]+);/iu;
/** The poem may contain assigned Tamil-script code points, ZWNJ/ZWJ, spaces, and a final full stop or question mark. */
const TAMIL_LINE = new RegExp(`^[\\p{Script=Tamil}${charClass(ZWNJ_ZWJ)} ]+[.?]?$`, "u");
const LATIN_LINE = /^[\p{Script=Latin}\p{M} .,;:!?'’()-]+$/u;

export type TextProblem = "html" | "control" | "bidi" | "invisible" | "empty" | "untrimmed";

export function findTextProblems(text: string): TextProblem[] {
  const problems: TextProblem[] = [];
  if (text.trim().length === 0) problems.push("empty");
  if (text !== text.trim() || / {2,}/u.test(text)) problems.push("untrimmed");
  if (HTML_TAG.test(text) || HTML_ENTITY.test(text)) problems.push("html");
  if (CONTROL.test(text)) problems.push("control");
  if (BIDI.test(text)) problems.push("bidi");
  if (INVISIBLE.test(text)) problems.push("invisible");
  return problems;
}

export function isTamilLine(text: string): boolean {
  return TAMIL_LINE.test(text) && text.normalize("NFC") === text;
}

export function isLatinTransliteration(text: string): boolean {
  return LATIN_LINE.test(text);
}

/** Words as the poem is printed: whitespace-separated. */
export function words(line: string): string[] {
  return line.split(/\s+/u).filter(Boolean);
}

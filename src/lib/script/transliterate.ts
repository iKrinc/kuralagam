/**
 * Tamil script → other scripts, letter for letter (docs/PLAN-v2.md §4.2). The Tamil text is never
 * changed; this renders the same sounds in a script the reader knows.
 *
 * Indic Unicode blocks share one layout, so most letters map by a fixed block offset from Tamil
 * (U+0B80). Tamil-only letters are mapped explicitly per script. Tamil spelling does not mark
 * voicing (க is k or g), and a letter-for-letter rendering keeps that: the UI says so.
 */

export type TargetScript = "deva" | "telu" | "knda" | "mlym" | "latn";

export const SCRIPTS: { id: TargetScript; bcp47: string; name: string; native: string }[] = [
  { id: "deva", bcp47: "ta-Deva", name: "Devanagari", native: "देवनागरी" },
  { id: "telu", bcp47: "ta-Telu", name: "Telugu", native: "తెలుగు" },
  { id: "knda", bcp47: "ta-Knda", name: "Kannada", native: "ಕನ್ನಡ" },
  { id: "mlym", bcp47: "ta-Mlym", name: "Malayalam", native: "മലയാളം" },
  { id: "latn", bcp47: "ta-Latn-t-ta-m0-iso", name: "Latin (ISO 15919)", native: "Latin" },
];

const TAMIL_BASE = 0x0b80;
const BASES: Record<Exclude<TargetScript, "latn">, number> = {
  deva: 0x0900,
  telu: 0x0c00,
  knda: 0x0c80,
  mlym: 0x0d00,
};

/** Tamil code points whose offset partner is missing or wrong in a target script. */
const OVERRIDES: Record<Exclude<TargetScript, "latn">, Record<string, string>> = {
  deva: { ஃ: "ः", ழ: "ऴ", ற: "ऱ", ன: "ऩ" },
  // Telugu: LLLA (ఴ, U+0C34) and RRA (ఱ); there is no NNNA, so ன is written ன→న.
  telu: { ஃ: "ః", ன: "న" },
  // Kannada: LLLA is ೞ (U+0CDE); no NNNA, so ன→ನ.
  knda: { ஃ: "ಃ", ழ: "ೞ", ன: "ನ" },
  mlym: { ஃ: "ഃ" },
};

const TAMIL_LETTER = /[஀-௿]/u;

function brahmic(text: string, target: Exclude<TargetScript, "latn">): string {
  const base = BASES[target];
  const overrides = OVERRIDES[target];
  let out = "";
  // NFC: Tamil two-part vowel signs (ொ ோ ௌ) are single code points there, and map by offset to
  // their single-code-point partners; NFD would split them into pieces other scripts do not recombine.
  for (const ch of text.normalize("NFC")) {
    if (overrides[ch]) out += overrides[ch];
    else if (TAMIL_LETTER.test(ch))
      out += String.fromCodePoint(ch.codePointAt(0)! - TAMIL_BASE + base);
    else out += ch;
  }
  return out.normalize("NFC");
}

// ISO 15919 for Tamil. Consonants carry an inherent "a" unless followed by a vowel sign or puḷḷi.
const CONSONANTS: Record<string, string> = {
  க: "k",
  ங: "ṅ",
  ச: "c",
  ஞ: "ñ",
  ட: "ṭ",
  ண: "ṇ",
  த: "t",
  ந: "n",
  ப: "p",
  ம: "m",
  ய: "y",
  ர: "r",
  ல: "l",
  வ: "v",
  ழ: "ḻ",
  ள: "ḷ",
  ற: "ṟ",
  ன: "ṉ",
  ஜ: "j",
  ஷ: "ṣ",
  ஸ: "s",
  ஹ: "h",
  ஶ: "ś",
};
const VOWELS: Record<string, string> = {
  அ: "a",
  ஆ: "ā",
  இ: "i",
  ஈ: "ī",
  உ: "u",
  ஊ: "ū",
  எ: "e",
  ஏ: "ē",
  ஐ: "ai",
  ஒ: "o",
  ஓ: "ō",
  ஔ: "au",
};
const SIGNS: Record<string, string> = {
  "ா": "ā",
  "ி": "i",
  "ீ": "ī",
  "ு": "u",
  "ூ": "ū",
  "ெ": "e",
  "ே": "ē",
  "ை": "ai",
  "ொ": "o",
  "ோ": "ō",
  "ௌ": "au",
};
const PULLI = "்";

function iso15919(text: string): string {
  const chars = [...text.normalize("NFC")];
  let out = "";
  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i]!;
    const next = chars[i + 1];
    if (CONSONANTS[ch]) {
      out += CONSONANTS[ch];
      if (next === PULLI) i++;
      else if (next && SIGNS[next]) {
        out += SIGNS[next];
        i++;
      } else out += "a";
    } else if (VOWELS[ch]) {
      // A vowel letter after a consonant with inherent "a" would be ambiguous ("ai" vs "a"+"i"): mark the break.
      out += (/[a]$/u.test(out) && /^[iu]/u.test(VOWELS[ch]) ? ":" : "") + VOWELS[ch];
    } else if (ch === "ஃ") out += "ḵ";
    else out += ch;
  }
  return out;
}

/** Render a Tamil line in another script. Non-Tamil characters (spaces, punctuation) pass through. */
export function transliterate(text: string, target: TargetScript): string {
  return target === "latn" ? iso15919(text) : brahmic(text, target);
}

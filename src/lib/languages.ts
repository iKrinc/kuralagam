// The single registry of meaning languages (CLAUDE.md §7). Names are shown in their own script; no flags.

export type Tier = 1 | 2 | 3;
export type Quality = "verified" | "standard" | "experimental";
export type FontKey =
  | "tamil"
  | "latin"
  | "devanagari"
  | "telugu"
  | "malayalam"
  | "kannada"
  | "bengali"
  | "gurmukhi"
  | "gujarati"
  | "oriya"
  | "sinhala"
  | "arabic"
  | "hebrew"
  | "thai"
  | "myanmar"
  | "cjk"
  | "olchiki"
  | "meitei";

export type Language = {
  code: string;
  englishName: string;
  nativeName: string;
  script: string;
  dir: "ltr" | "rtl";
  ttsTags: string[];
  tier: Tier;
  quality: Quality;
  fontKey: FontKey;
};

type Row = [
  code: string,
  english: string,
  native: string,
  script: string,
  font: FontKey,
  tts: string[],
  quality?: Quality,
];
const RTL = new Set(["ar", "ur", "fa", "he", "sd", "ks"]);

const TIER1: Row[] = [
  ["ta", "Tamil", "தமிழ்", "Taml", "tamil", ["ta-IN", "ta-LK", "ta-SG", "ta-MY", "ta"]],
  ["en", "English", "English", "Latn", "latin", ["en-IN", "en-GB", "en-US", "en"]],
  ["hi", "Hindi", "हिन्दी", "Deva", "devanagari", ["hi-IN", "hi"]],
  ["te", "Telugu", "తెలుగు", "Telu", "telugu", ["te-IN", "te"]],
  ["ml", "Malayalam", "മലയാളം", "Mlym", "malayalam", ["ml-IN", "ml"]],
  ["kn", "Kannada", "ಕನ್ನಡ", "Knda", "kannada", ["kn-IN", "kn"]],
];

const TIER2: Row[] = [
  ["mr", "Marathi", "मराठी", "Deva", "devanagari", ["mr-IN", "mr"]],
  ["gu", "Gujarati", "ગુજરાતી", "Gujr", "gujarati", ["gu-IN", "gu"]],
  ["bn", "Bengali", "বাংলা", "Beng", "bengali", ["bn-IN", "bn-BD", "bn"]],
  ["pa", "Punjabi", "ਪੰਜਾਬੀ", "Guru", "gurmukhi", ["pa-IN", "pa-Guru-IN", "pa"]],
  ["or", "Odia", "ଓଡ଼ିଆ", "Orya", "oriya", ["or-IN", "or"]],
  ["as", "Assamese", "অসমীয়া", "Beng", "bengali", ["as-IN", "as"]],
  ["ur", "Urdu", "اردو", "Arab", "arabic", ["ur-IN", "ur-PK", "ur"]],
  ["ne", "Nepali", "नेपाली", "Deva", "devanagari", ["ne-NP", "ne-IN", "ne"]],
  ["si", "Sinhala", "සිංහල", "Sinh", "sinhala", ["si-LK", "si"]],
  ["sa", "Sanskrit", "संस्कृतम्", "Deva", "devanagari", ["sa-IN", "sa"]],
  ["kok", "Konkani", "कोंकणी", "Deva", "devanagari", ["kok-IN", "kok"], "experimental"],
  ["mai", "Maithili", "मैथिली", "Deva", "devanagari", ["mai-IN", "mai"], "experimental"],
  ["mni", "Manipuri (Meitei)", "ꯃꯤꯇꯩꯂꯣꯟ", "Mtei", "meitei", ["mni-IN", "mni"], "experimental"],
  ["sd", "Sindhi", "سنڌي", "Arab", "arabic", ["sd-IN", "sd-PK", "sd"], "experimental"],
  ["ks", "Kashmiri", "کٲشُر", "Arab", "arabic", ["ks-IN", "ks"], "experimental"],
  ["doi", "Dogri", "डोगरी", "Deva", "devanagari", ["doi-IN", "doi"], "experimental"],
  ["brx", "Bodo", "बड़ो", "Deva", "devanagari", ["brx-IN", "brx"], "experimental"],
  ["sat", "Santali", "ᱥᱟᱱᱛᱟᱲᱤ", "Olck", "olchiki", ["sat-IN", "sat"], "experimental"],
  ["tcy", "Tulu", "ತುಳು", "Knda", "kannada", ["tcy-IN", "tcy"], "experimental"],
];

const TIER3: Row[] = [
  ["ms", "Malay", "Bahasa Melayu", "Latn", "latin", ["ms-MY", "ms"]],
  ["id", "Indonesian", "Bahasa Indonesia", "Latn", "latin", ["id-ID", "id", "in"]],
  ["th", "Thai", "ไทย", "Thai", "thai", ["th-TH", "th"]],
  ["my", "Burmese", "မြန်မာ", "Mymr", "myanmar", ["my-MM", "my"]],
  ["vi", "Vietnamese", "Tiếng Việt", "Latn", "latin", ["vi-VN", "vi"]],
  [
    "zh-Hans",
    "Chinese (Simplified)",
    "简体中文",
    "Hans",
    "cjk",
    ["zh-CN", "zh-SG", "zh-Hans", "zh"],
  ],
  ["zh-Hant", "Chinese (Traditional)", "繁體中文", "Hant", "cjk", ["zh-TW", "zh-HK", "zh-Hant"]],
  ["ja", "Japanese", "日本語", "Jpan", "cjk", ["ja-JP", "ja"]],
  ["ko", "Korean", "한국어", "Kore", "cjk", ["ko-KR", "ko"]],
  ["ar", "Arabic", "العربية", "Arab", "arabic", ["ar-SA", "ar-EG", "ar"]],
  ["fa", "Persian", "فارسی", "Arab", "arabic", ["fa-IR", "fa"]],
  ["he", "Hebrew", "עברית", "Hebr", "hebrew", ["he-IL", "he", "iw"]],
  ["tr", "Turkish", "Türkçe", "Latn", "latin", ["tr-TR", "tr"]],
  ["ru", "Russian", "Русский", "Cyrl", "latin", ["ru-RU", "ru"]],
  ["uk", "Ukrainian", "Українська", "Cyrl", "latin", ["uk-UA", "uk"]],
  ["pl", "Polish", "Polski", "Latn", "latin", ["pl-PL", "pl"]],
  ["cs", "Czech", "Čeština", "Latn", "latin", ["cs-CZ", "cs"]],
  ["de", "German", "Deutsch", "Latn", "latin", ["de-DE", "de"]],
  ["fr", "French", "Français", "Latn", "latin", ["fr-FR", "fr"]],
  ["es", "Spanish", "Español", "Latn", "latin", ["es-ES", "es-MX", "es"]],
  ["pt", "Portuguese", "Português", "Latn", "latin", ["pt-BR", "pt-PT", "pt"]],
  ["it", "Italian", "Italiano", "Latn", "latin", ["it-IT", "it"]],
  ["nl", "Dutch", "Nederlands", "Latn", "latin", ["nl-NL", "nl"]],
  ["sv", "Swedish", "Svenska", "Latn", "latin", ["sv-SE", "sv"]],
  ["fi", "Finnish", "Suomi", "Latn", "latin", ["fi-FI", "fi"]],
  ["el", "Greek", "Ελληνικά", "Grek", "latin", ["el-GR", "el"]],
  ["la", "Latin", "Latina", "Latn", "latin", ["la"], "experimental"],
  ["sw", "Swahili", "Kiswahili", "Latn", "latin", ["sw-KE", "sw-TZ", "sw"]],
  ["fil", "Filipino", "Filipino", "Latn", "latin", ["fil-PH", "fil", "tl"]],
];

function toLanguages(rows: Row[], tier: Tier): Language[] {
  return rows.map(
    ([code, englishName, nativeName, script, fontKey, ttsTags, quality = "standard"]) => ({
      code,
      englishName,
      nativeName,
      script,
      dir: RTL.has(code) ? "rtl" : "ltr",
      ttsTags,
      tier,
      quality,
      fontKey,
    }),
  );
}

export const LANGUAGES: readonly Language[] = [
  ...toLanguages(TIER1, 1),
  ...toLanguages(TIER2, 2),
  ...toLanguages(TIER3, 3),
];

const BY_CODE = new Map(LANGUAGES.map((l) => [l.code, l]));

export function getLanguage(code: string): Language | undefined {
  return BY_CODE.get(code);
}

export const DEFAULT_LANGUAGE = "en";
export const MAX_SIDE_BY_SIDE = 3;

/** Allowlist check for `?lang=` and stored preferences (CLAUDE.md §10). */
export function isLanguageCode(value: unknown): value is string {
  return typeof value === "string" && value.length <= 8 && BY_CODE.has(value);
}

/**
 * First of the user's preferred languages that has meaning data, otherwise English.
 * Matches exact tag, then primary subtag (zh-TW → zh-Hant, zh-CN → zh-Hans).
 */
export function pickDefaultLanguage(
  preferred: readonly string[],
  available: ReadonlySet<string>,
): string {
  for (const raw of preferred) {
    const tag = raw.toLowerCase();
    const exact = LANGUAGES.find((l) => l.code.toLowerCase() === tag);
    if (exact && available.has(exact.code)) return exact.code;
    if (tag.startsWith("zh")) {
      const zh = /tw|hk|mo|hant/u.test(tag) ? "zh-Hant" : "zh-Hans";
      if (available.has(zh)) return zh;
      continue;
    }
    const primary = tag.split("-")[0]!;
    const byPrimary = LANGUAGES.find(
      (l) => l.code === primary || l.ttsTags.some((t) => t.toLowerCase() === primary),
    );
    if (byPrimary && available.has(byPrimary.code)) return byPrimary.code;
  }
  return DEFAULT_LANGUAGE;
}

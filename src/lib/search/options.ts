import type { Options } from "minisearch";

/** One searchable document per kural. Shared by scripts/build-data.ts and the client so both tokenise alike. */
export type SearchDoc = { id: number; ta: string; tr: string; en: string };

/** NFC and lower-case; Tamil is matched as written. */
function normaliseTerm(term: string): string {
  return term.normalize("NFC").toLowerCase();
}

export const SEARCH_OPTIONS: Options<SearchDoc> = {
  fields: ["ta", "tr", "en"],
  storeFields: [],
  tokenize: (text) => text.split(/[\s\p{P}\p{S}]+/u).filter(Boolean),
  processTerm: (term) => {
    const t = normaliseTerm(term);
    return t.length > 0 ? t : null;
  },
  searchOptions: {
    boost: { ta: 2, tr: 1.5, en: 1 },
    prefix: true,
    fuzzy: (term) => (term.length > 4 ? 0.2 : false),
    combineWith: "AND",
  },
};

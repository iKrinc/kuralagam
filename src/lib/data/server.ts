// Build-time data access for server components (static export). Never imported by client code.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { cache } from "react";
import { z } from "@/lib/zod";
import {
  KuralSchema,
  MeaningSchema,
  SourceSchema,
  StructureSchema,
  TranslationFileSchema,
  chapterRange,
  type Kural,
  type Meaning,
  type Source,
  type Structure,
  type Verse,
} from "./schema";

const DATA = join(process.cwd(), "data");

export const getStructure = cache((): Structure =>
  StructureSchema.parse(JSON.parse(readFileSync(join(DATA, "canonical/structure.json"), "utf8"))),
);

export const getKurals = cache((): Kural[] =>
  z
    .array(KuralSchema)
    .parse(JSON.parse(readFileSync(join(DATA, "canonical/kurals.ta.json"), "utf8"))),
);

export const getSources = cache((): Source[] =>
  z
    .array(SourceSchema)
    .parse(JSON.parse(readFileSync(join(DATA, "meanings/sources.json"), "utf8"))),
);

/** English plain meanings for a chapter, pre-rendered into HTML for crawlers and no-JS users. */
export const getMeanings = cache((lang: string, chapter: number): Meaning[] => {
  try {
    return z
      .array(MeaningSchema)
      .parse(JSON.parse(readFileSync(join(DATA, "meanings", lang, `${chapter}.json`), "utf8")));
  } catch {
    return [];
  }
});

export function getKural(n: number): Kural | undefined {
  return getKurals()[n - 1];
}

export function getChapterKurals(chapter: number): Kural[] {
  const [first, last] = chapterRange(chapter);
  return getKurals().slice(first - 1, last);
}

export function getMeaning(lang: string, n: number, chapter: number): Meaning | undefined {
  return getMeanings(lang, chapter).find((m) => m.n === n);
}

/** A verified verse translation (data/translations/<id>.json), by kural number. Empty if absent. */
export const getTranslation = cache((id: string): Map<number, Verse> => {
  try {
    const file = TranslationFileSchema.parse(
      JSON.parse(readFileSync(join(DATA, "translations", `${id}.json`), "utf8")),
    );
    return new Map(file.kurals.map((v) => [v.n, v]));
  } catch {
    return new Map();
  }
});

// Build-time schemas (full Zod). Browser code imports constants from ./constants, types from here
// with `import type`, and runtime parsers from ./runtime-schemas, so full Zod never ships to clients.
import { z } from "@/lib/zod";
import { CHAPTER_COUNT, KURAL_COUNT, MAX_IYALS } from "./constants";

export * from "./constants";

const Paal = z.union([z.literal(1), z.literal(2), z.literal(3)]);

export const ChapterSchema = z.strictObject({
  n: z.number().int().min(1).max(CHAPTER_COUNT),
  ta: z.string().min(1),
  en: z.string().min(1),
  tr: z.string().min(1),
  paal: Paal,
  iyal: z.number().int().min(1).max(MAX_IYALS),
  first: z.number().int().min(1).max(KURAL_COUNT),
  last: z.number().int().min(1).max(KURAL_COUNT),
});
export type Chapter = z.infer<typeof ChapterSchema>;

export const IyalSchema = z.strictObject({
  n: z.number().int().min(1).max(MAX_IYALS),
  ta: z.string().min(1),
  en: z.string().min(1),
  tr: z.string().min(1),
  paal: Paal,
  firstChapter: z.number().int(),
  lastChapter: z.number().int(),
});
export type Iyal = z.infer<typeof IyalSchema>;

export const PaalSchema = z.strictObject({
  n: Paal,
  ta: z.string().min(1),
  en: z.string().min(1),
  tr: z.string().min(1),
  firstChapter: z.number().int(),
  lastChapter: z.number().int(),
});
export type PaalInfo = z.infer<typeof PaalSchema>;

export const StructureSchema = z.strictObject({
  paals: z.array(PaalSchema),
  iyals: z.array(IyalSchema),
  chapters: z.array(ChapterSchema),
});
export type Structure = z.infer<typeof StructureSchema>;

export const KuralSchema = z.strictObject({
  n: z.number().int().min(1).max(KURAL_COUNT),
  ch: z.number().int().min(1).max(CHAPTER_COUNT),
  l1: z.string().min(1),
  l2: z.string().min(1),
  tr1: z.string().min(1),
  tr2: z.string().min(1),
});
export type Kural = z.infer<typeof KuralSchema>;

export const MeaningSchema = z.strictObject({
  n: z.number().int().min(1).max(KURAL_COUNT),
  text: z.string().min(1).max(600),
  src: z.string().min(1),
});
export type Meaning = z.infer<typeof MeaningSchema>;

export const SourceSchema = z.strictObject({
  id: z.string().min(1),
  lang: z.string().min(2),
  kind: z.enum(["translation", "commentary", "plain-meaning"]),
  author: z.string().min(1),
  work: z.string().min(1),
  year: z.number().int().optional(),
  license: z.string().min(1),
  url: z.string().min(1),
  method: z.enum(["human", "ai", "ai-reviewed"]),
  quality: z.enum(["verified", "standard", "experimental"]),
});
export type Source = z.infer<typeof SourceSchema>;

/** A verse translation of one kural, in the translator's own lines (2, or 4 for a quatrain). */
export const VerseSchema = z.strictObject({
  n: z.number().int().min(1).max(KURAL_COUNT),
  lines: z.array(z.string().min(1).max(200)).min(2).max(4),
});
export type Verse = z.infer<typeof VerseSchema>;

/** data/translations/<id>.json: one human translation, checked against the printed book. */
export const TranslationFileSchema = z.strictObject({
  source: z.string().min(1),
  count: z.number().int().min(1).max(KURAL_COUNT),
  kurals: z.array(VerseSchema).min(1).max(KURAL_COUNT),
});
export type TranslationFile = z.infer<typeof TranslationFileSchema>;

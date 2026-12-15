// Runtime (browser) parsers for the static data shards, in Zod Mini. Build-time validation of the
// same shapes, with every text-safety rule, lives in schema.ts + scripts/lib/validate.ts.
import { z } from "@/lib/zod-mini";
import { CHAPTER_COUNT, KURAL_COUNT } from "./constants";

const kuralNumber = z.number().check(z.int(), z.minimum(1), z.maximum(KURAL_COUNT));

export const KuralRT = z.object({
  n: kuralNumber,
  ch: z.number().check(z.int(), z.minimum(1), z.maximum(CHAPTER_COUNT)),
  l1: z.string(),
  l2: z.string(),
  tr1: z.string(),
  tr2: z.string(),
});

export const MeaningRT = z.object({
  n: kuralNumber,
  text: z.string().check(z.maxLength(600)),
  src: z.string(),
});

export const SourceRT = z.object({
  id: z.string(),
  lang: z.string(),
  kind: z.enum(["translation", "commentary", "plain-meaning"]),
  author: z.string(),
  work: z.string(),
  year: z.optional(z.number()),
  license: z.string(),
  url: z.string(),
  method: z.enum(["human", "ai", "ai-reviewed"]),
  quality: z.enum(["verified", "standard", "experimental"]),
});

export const KuralsRT = z.array(KuralRT);
export const MeaningsRT = z.array(MeaningRT);
export const SourcesRT = z.array(SourceRT);
export const MeaningIndexRT = z.record(z.string(), z.object({ chapters: z.array(z.number()) }));

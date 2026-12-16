// Data files of the human-recitation pipeline (docs/DECISIONS.md, 2026-12-15/16):
//   data/audio/ta.timings.json  machine alignment (scripts/audio-align.ts)
//   data/audio/ta.review.json   a listener's decisions (scripts/audio-review.ts), committed
//   public/audio/ta.json        what ships: only kurals a listener approved (scripts/audio-apply.ts)
import { z } from "zod";

const seconds = z.number().finite().min(0).max(3600);

export const TimingsSchema = z.object({
  kurals: z.record(
    z.string().regex(/^\d{1,4}$/u),
    z.object({ chapter: z.number().int().min(1).max(133), start: seconds, end: seconds }),
  ),
  chapters: z.record(z.string(), z.object({ ok: z.boolean(), reason: z.string().optional() })),
});
export type Timings = z.infer<typeof TimingsSchema>;

export const DecisionSchema = z
  .object({
    status: z.enum(["ok", "wrong"]),
    start: seconds,
    end: seconds,
    at: z.string().max(40),
  })
  .refine((d) => d.end > d.start && d.end - d.start <= 40, "clip must be 0–40 s long");
export type Decision = z.infer<typeof DecisionSchema>;

export const ReviewSchema = z.record(z.string().regex(/^\d{1,4}$/u), DecisionSchema);
export type Review = z.infer<typeof ReviewSchema>;

/** Kurals a listener approved, with the (possibly nudged) times they approved, in order. */
export function approved(review: Review): { n: number; start: number; end: number }[] {
  return Object.entries(review)
    .filter(([, d]) => d.status === "ok")
    .map(([n, d]) => ({ n: Number(n), start: d.start, end: d.end }))
    .filter(({ n }) => n >= 1 && n <= 1330)
    .sort((a, b) => a.n - b.n);
}

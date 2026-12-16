/**
 * Encodes a clip for every kural a listener marked OK in data/audio/ta.review.json, using the
 * times they approved, into public/audio/ta/<n>.opus, and writes public/audio/ta.json (the list
 * the app reads, with credit). Kurals that are not approved get no file and no entry.
 * Usage: pnpm exec tsx scripts/audio-apply.ts
 */
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { LIBRIVOX } from "./fetch-audio-meta";
import { approved, ReviewSchema, TimingsSchema } from "./lib/audio-data";
import { decodeToRms, encodeOpus, openAudioPage } from "./lib/browser-audio";
import { muxOggOpus } from "./lib/ogg";

const ROOT = process.cwd();
const OUT = join(ROOT, "public", "audio", "ta");
const REVIEW = join(ROOT, "data", "audio", "ta.review.json");
const timings = TimingsSchema.parse(
  JSON.parse(readFileSync(join(ROOT, "data", "audio", "ta.timings.json"), "utf8")),
);
const ok = approved(
  existsSync(REVIEW) ? ReviewSchema.parse(JSON.parse(readFileSync(REVIEW, "utf8"))) : {},
);

mkdirSync(OUT, { recursive: true });
// A clip whose approval was withdrawn must not linger.
const keep = new Set(ok.map((k) => `${k.n}.opus`));
for (const f of readdirSync(OUT)) if (!keep.has(f)) rmSync(join(OUT, f));

const byChapter = new Map<number, typeof ok>();
for (const k of ok) {
  const ch = timings.kurals[k.n]!.chapter;
  byChapter.set(ch, [...(byChapter.get(ch) ?? []), k]);
}

const { page, close } = await openAudioPage(ROOT);
try {
  for (const [ch, list] of byChapter) {
    await decodeToRms(
      page,
      join(ROOT, "data", "raw", "librivox", `${String(ch).padStart(3, "0")}.mp3`),
      1,
    );
    for (const k of list) {
      const packets = await encodeOpus(page, k.start, k.end);
      const ogg = muxOggOpus(
        packets.map((p) => ({ data: Uint8Array.from(p.data), samples: p.samples })),
        {
          comments: [
            `TITLE=Thirukkural ${k.n}`,
            `ARTIST=${LIBRIVOX.reader} (LibriVox)`,
            `LICENSE=${LIBRIVOX.license}`,
          ],
        },
      );
      writeFileSync(join(OUT, `${k.n}.opus`), ogg);
    }
    console.log(`chapter ${ch}: ${list.length} clip(s)`);
  }
} finally {
  await close();
}

const index = {
  reader: LIBRIVOX.reader,
  license: LIBRIVOX.license,
  url: LIBRIVOX.url,
  kurals: ok.map((k) => k.n),
};
writeFileSync(join(ROOT, "public", "audio", "ta.json"), `${JSON.stringify(index)}\n`);
console.log(`${ok.length} verified clip(s) ready`);

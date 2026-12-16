/**
 * Aligns each LibriVox chapter recording with its ten couplets and writes only the timings to
 * data/audio/ta.timings.json. Nothing here is shipped: a listener checks every kural with
 * scripts/audio-review.ts, and scripts/audio-apply.ts encodes only the approved ones.
 * Usage: pnpm exec tsx scripts/audio-align.ts [fromChapter] [toChapter]
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { chapterRange } from "../src/lib/data/constants";
import { TimingsSchema, type Timings } from "./lib/audio-data";
import { decodeToRms, openAudioPage } from "./lib/browser-audio";
import { alignChapter, speechSegments, syllableUnits } from "./lib/segments";

const ROOT = process.cwd();
const RAW = join(ROOT, "data", "raw", "librivox");
const FILE = join(ROOT, "data", "audio", "ta.timings.json");
const WINDOW = 0.05;
const KURALS = JSON.parse(
  readFileSync(join(ROOT, "data", "canonical", "kurals.ta.json"), "utf8"),
) as { l1: string; l2: string }[];

mkdirSync(join(ROOT, "data", "audio"), { recursive: true });
const timings: Timings = existsSync(FILE)
  ? TimingsSchema.parse(JSON.parse(readFileSync(FILE, "utf8")))
  : { kurals: {}, chapters: {} };
const save = () => writeFileSync(FILE, `${JSON.stringify(timings, null, 1)}\n`);

const from = Number(process.argv[2] ?? 1);
const to = Number(process.argv[3] ?? 133);
const { page, close } = await openAudioPage(ROOT);
try {
  for (let ch = from; ch <= to; ch++) {
    const file = join(RAW, `${String(ch).padStart(3, "0")}.mp3`);
    if (!existsSync(file)) {
      timings.chapters[ch] = { ok: false, reason: "recording not downloaded" };
      continue;
    }
    const [first, last] = chapterRange(ch);
    const units = KURALS.slice(first - 1, last).map((k) => syllableUnits(`${k.l1} ${k.l2}`));
    const segs = speechSegments(await decodeToRms(page, file, WINDOW), WINDOW);
    // A poor fit is still the best starting point for the listener; it is flagged, not dropped.
    const strict = alignChapter(segs, units);
    const analysis = strict.ok ? strict : alignChapter(segs, units, Infinity);
    if (!analysis.ok) {
      timings.chapters[ch] = { ok: false, reason: analysis.reason };
      console.warn(`chapter ${ch}: ${analysis.reason}`);
      continue;
    }
    timings.chapters[ch] = strict.ok ? { ok: true } : { ok: false, reason: strict.reason };
    for (const c of analysis.clips)
      timings.kurals[first + c.index] = {
        chapter: ch,
        start: +c.start.toFixed(2),
        end: +c.end.toFixed(2),
      };
    console.log(`chapter ${ch}: ${strict.ok ? "aligned" : `low confidence (${strict.reason})`}`);
    save();
  }
} finally {
  save();
  await close();
}

/**
 * Cuts a short Tamil clip for every kural from the LibriVox chapter recordings (public domain):
 * decode in headless Chromium → speech segments → pick the two Tamil lines → encode Opus with
 * WebCodecs → mux Ogg Opus → public/audio/ta/<n>.opus. Writes data/audio/ta.json (timings,
 * provenance, and chapters that were skipped because they did not fit the pattern).
 * Usage: pnpm exec tsx scripts/audio-clips.ts [fromChapter] [toChapter]
 */
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { chromium } from "@playwright/test";
import { chapterRange } from "../src/lib/data/constants";
import { LIBRIVOX } from "./fetch-audio-meta";
import { muxOggOpus } from "./lib/ogg";
import { alignChapter, speechSegments, syllableUnits, type KuralClip } from "./lib/segments";

const ROOT = process.cwd();
const RAW = join(ROOT, "data", "raw", "librivox");
const OUT = join(ROOT, "public", "audio", "ta");
const INDEX = join(ROOT, "data", "audio", "ta.json");
const PORT = 4191;
const WINDOW = 0.05;
const KURALS = JSON.parse(
  readFileSync(join(ROOT, "data", "canonical", "kurals.ta.json"), "utf8"),
) as { n: number; l1: string; l2: string }[];

/** `verified` stays false until a listener confirms the clip is exactly this couplet. */
type Entry = {
  n: number;
  chapter: number;
  start: number;
  end: number;
  bytes: number;
  verified: boolean;
};
type Index = {
  source: typeof LIBRIVOX;
  kurals: Record<string, Entry>;
  skipped: Record<string, string>;
};

mkdirSync(OUT, { recursive: true });
mkdirSync(join(ROOT, "data", "audio"), { recursive: true });
const index: Index = existsSync(INDEX)
  ? JSON.parse(readFileSync(INDEX, "utf8"))
  : { source: LIBRIVOX, kurals: {}, skipped: {} };
index.source = LIBRIVOX;

// A secure (localhost) origin is required for WebCodecs.
const server = spawn(
  process.execPath,
  [join(ROOT, "scripts", "serve-static.mjs"), join(ROOT, "public"), String(PORT)],
  { stdio: "ignore" },
);
await new Promise((r) => setTimeout(r, 800));
const browser = await chromium.launch();
const page = await browser.newPage();
await page.goto(`http://localhost:${PORT}/favicon.svg`);
// tsx (esbuild keepNames) wraps functions in __name(); provide it inside the page too.
await page.evaluate("globalThis.__name = (fn) => fn");

const from = Number(process.argv[2] ?? 1);
const to = Number(process.argv[3] ?? 133);
try {
  for (let ch = from; ch <= to; ch++) {
    const file = join(RAW, `${String(ch).padStart(3, "0")}.mp3`);
    if (!existsSync(file)) {
      index.skipped[ch] = "recording not downloaded";
      continue;
    }
    const b64 = readFileSync(file).toString("base64");
    const rms = await page.evaluate(
      async ({ data, win }) => {
        const bytes = Uint8Array.from(atob(data), (c) => c.charCodeAt(0));
        const buf = await new OfflineAudioContext(1, 1, 48000).decodeAudioData(bytes.buffer);
        const ch0 = buf.getChannelData(0);
        (globalThis as unknown as { __pcm: Float32Array }).__pcm = ch0;
        const size = Math.round(buf.sampleRate * win);
        const out: number[] = [];
        for (let i = 0; i < ch0.length; i += size) {
          let s = 0;
          for (let j = i; j < Math.min(i + size, ch0.length); j++) s += ch0[j]! * ch0[j]!;
          out.push(Math.sqrt(s / size));
        }
        return out;
      },
      { data: b64, win: WINDOW },
    );
    const [firstN, lastN] = chapterRange(ch);
    const units = KURALS.slice(firstN - 1, lastN).map((k) => syllableUnits(`${k.l1} ${k.l2}`));
    const segs = speechSegments(rms, WINDOW);
    if (process.env.SEGMENTS_DEBUG)
      writeFileSync(
        join(ROOT, "data", "raw", "librivox", `${ch}.segments.json`),
        JSON.stringify(segs),
      );
    const analysis = alignChapter(segs, units);
    if (!analysis.ok) {
      index.skipped[ch] = analysis.reason;
      console.warn(`chapter ${ch}: skipped (${analysis.reason})`);
      continue;
    }
    delete index.skipped[ch];
    const [first] = chapterRange(ch);
    for (const clip of analysis.clips) await encodeClip(first + clip.index, ch, clip);
    console.log(`chapter ${ch}: 10 clips`);
    writeFileSync(INDEX, `${JSON.stringify(index, null, 1)}\n`);
  }
} finally {
  writeFileSync(INDEX, `${JSON.stringify(index, null, 1)}\n`);
  await browser.close();
  server.kill();
}

async function encodeClip(n: number, chapter: number, clip: KuralClip): Promise<void> {
  const packets = await page.evaluate(
    async ({ start, end }) => {
      const pcm = (globalThis as unknown as { __pcm: Float32Array }).__pcm;
      const rate = 48000;
      const slice = pcm.slice(Math.floor(start * rate), Math.ceil(end * rate));
      // 30 ms fade in/out so clips never click.
      const fade = Math.floor(0.03 * rate);
      for (let i = 0; i < fade && i < slice.length; i++) {
        slice[i]! *= i / fade;
        slice[slice.length - 1 - i]! *= i / fade;
      }
      const chunks: { data: number[]; samples: number }[] = [];
      const encoder = new AudioEncoder({
        output: (chunk) => {
          const data = new Uint8Array(chunk.byteLength);
          chunk.copyTo(data);
          chunks.push({
            data: Array.from(data),
            samples: Math.round(((chunk.duration ?? 20000) * rate) / 1e6),
          });
        },
        error: (e) => {
          throw e;
        },
      });
      encoder.configure({ codec: "opus", sampleRate: rate, numberOfChannels: 1, bitrate: 24000 });
      encoder.encode(
        new AudioData({
          format: "f32-planar",
          sampleRate: rate,
          numberOfFrames: slice.length,
          numberOfChannels: 1,
          timestamp: 0,
          data: slice,
        }),
      );
      await encoder.flush();
      encoder.close();
      return chunks;
    },
    { start: clip.start, end: clip.end },
  );
  const ogg = muxOggOpus(
    packets.map((p) => ({ data: Uint8Array.from(p.data), samples: p.samples })),
    {
      comments: [
        `TITLE=Thirukkural ${n}`,
        `ARTIST=${LIBRIVOX.reader} (LibriVox)`,
        `LICENSE=${LIBRIVOX.license}`,
      ],
    },
  );
  writeFileSync(join(OUT, `${n}.opus`), ogg);
  index.kurals[n] = {
    n,
    chapter,
    start: +clip.start.toFixed(2),
    end: +clip.end.toFixed(2),
    bytes: ogg.length,
    verified: false,
  };
}

// Headless-Chromium audio helpers for the LibriVox pipeline (scripts/audio-align.ts,
// scripts/audio-apply.ts): decode an MP3, measure loudness, and encode Opus with WebCodecs.
// A localhost (secure) origin is required for WebCodecs, so a tiny static server is started.
import { spawn } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { chromium, type Page } from "@playwright/test";

export type OpusChunk = { data: number[]; samples: number };

export async function openAudioPage(root: string, port = 4191) {
  const server = spawn(
    process.execPath,
    [join(root, "scripts", "serve-static.mjs"), join(root, "public"), String(port)],
    { stdio: "ignore" },
  );
  await new Promise((r) => setTimeout(r, 800));
  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.goto(`http://localhost:${port}/favicon.svg`);
  // tsx (esbuild keepNames) wraps functions in __name(); provide it inside the page too.
  await page.evaluate("globalThis.__name = (fn) => fn");
  const close = async () => {
    await browser.close();
    server.kill();
  };
  return { page, close };
}

/** Decode an MP3 into the page (kept there as 48 kHz mono PCM) and return per-window RMS. */
export async function decodeToRms(page: Page, file: string, windowSec: number): Promise<number[]> {
  const b64 = readFileSync(file).toString("base64");
  return page.evaluate(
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
    { data: b64, win: windowSec },
  );
}

/** Encode [start, end] seconds of the decoded PCM as 24 kbps mono Opus packets. */
export async function encodeOpus(page: Page, start: number, end: number): Promise<OpusChunk[]> {
  return page.evaluate(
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
    { start, end },
  );
}

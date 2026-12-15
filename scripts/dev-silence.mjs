// Dev probe: decode an mp3 in headless Chromium and list speech segments separated by silence.
import { chromium } from "@playwright/test";
import { readFileSync } from "node:fs";
const file = process.argv[2];
const b64 = readFileSync(file).toString("base64");
const browser = await chromium.launch();
const page = await browser.newPage();
const out = await page.evaluate(async (data) => {
  const bytes = Uint8Array.from(atob(data), (c) => c.charCodeAt(0));
  const ctx = new OfflineAudioContext(1, 1, 22050);
  const buf = await ctx.decodeAudioData(bytes.buffer);
  const ch = buf.getChannelData(0);
  const win = Math.round(buf.sampleRate * 0.05);
  const rms = [];
  for (let i = 0; i < ch.length; i += win) {
    let s = 0;
    for (let j = i; j < Math.min(i + win, ch.length); j++) s += ch[j] * ch[j];
    rms.push(Math.sqrt(s / win));
  }
  const sorted = [...rms].sort((a, b) => a - b);
  const floor = sorted[Math.floor(sorted.length * 0.1)];
  const thr = Math.max(floor * 4, 0.01);
  const segs = [];
  let start = null,
    quiet = 0;
  rms.forEach((v, i) => {
    const t = i * 0.05;
    if (v > thr) {
      if (start === null) start = t;
      quiet = 0;
    } else if (start !== null && ++quiet * 0.05 >= 0.6) {
      segs.push([start, t - quiet * 0.05]);
      start = null;
      quiet = 0;
    }
  });
  if (start !== null) segs.push([start, rms.length * 0.05]);
  return {
    duration: buf.duration,
    thr,
    segs: segs.map(([a, b]) => [+a.toFixed(2), +b.toFixed(2)]),
  };
}, b64);
console.log("duration", out.duration.toFixed(1), "s; segments:", out.segs.length);
console.log(out.segs.map(([a, b]) => `${a}-${b} (${(b - a).toFixed(1)})`).join("  "));
await browser.close();

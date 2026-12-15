/**
 * Downloads the LibriVox recording of the Thirukkural (read in Tamil by Jothi Tharavant; Public
 * Domain Mark 1.0) into data/raw/librivox/ (git-ignored, untrusted). One 64 kbps MP3 per chapter.
 * Usage: pnpm exec tsx scripts/fetch-audio.ts [fromChapter] [toChapter]
 */
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { LIBRIVOX, librivoxFile } from "./fetch-audio-meta";
import { USER_AGENT } from "./sources.config";

const dir = join(process.cwd(), "data", "raw", "librivox");
mkdirSync(dir, { recursive: true });
const from = Number(process.argv[2] ?? 1);
const to = Number(process.argv[3] ?? 133);
const manifestPath = join(dir, "manifest.json");
const manifest: Record<string, { sha256: string; bytes: number }> = existsSync(manifestPath)
  ? JSON.parse(readFileSync(manifestPath, "utf8"))
  : {};

for (let ch = from; ch <= to; ch++) {
  const out = join(dir, `${String(ch).padStart(3, "0")}.mp3`);
  if (existsSync(out) && statSync(out).size > 100_000 && manifest[ch]) continue;
  const url = `https://archive.org/download/${LIBRIVOX.item}/${librivoxFile(ch)}`;
  for (let attempt = 1; ; attempt++) {
    try {
      const res = await fetch(url, { headers: { "User-Agent": USER_AGENT } });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const buf = Buffer.from(await res.arrayBuffer());
      writeFileSync(out, buf);
      manifest[ch] = { sha256: createHash("sha256").update(buf).digest("hex"), bytes: buf.length };
      writeFileSync(manifestPath, JSON.stringify(manifest, null, 1));
      console.log(`chapter ${ch}: ${(buf.length / 1e6).toFixed(1)} MB`);
      break;
    } catch (error) {
      if (attempt >= 4) {
        console.error(`chapter ${ch} failed: ${String(error)}`);
        break;
      }
      await new Promise((r) => setTimeout(r, 2000 * attempt));
    }
  }
}

"use client";

import { SITE_URL } from "@/lib/site";
import type { Kural } from "@/lib/data/schema";
import { getLanguage } from "@/lib/languages";
import type { Quote } from "./clipboard";

const W = 1200;
const H = 630;
const SERIF_TA = '"Noto Serif Tamil Variable", "Noto Serif Tamil", serif';
const SANS = '"Atkinson Hyperlegible Next Variable", system-ui, sans-serif';

/** The site's own font list for a language, so the image does not mix fonts inside a sentence. */
function fontFor(lang: string): string {
  const probe = document.createElement("span");
  probe.lang = lang;
  document.body.append(probe);
  const family = getComputedStyle(probe).fontFamily;
  probe.remove();
  return family || SANS;
}

/** Pieces a line may break between: words, or characters where the script has no spaces. */
function pieces(text: string, lang: string): string[] {
  if (!/^(?:zh|ja|th|my)/u.test(lang)) return text.split(/(?<=\s)/u);
  if (typeof Intl.Segmenter !== "function") return Array.from(text);
  return [...new Intl.Segmenter(lang, { granularity: "word" }).segment(text)].map((s) => s.segment);
}

/** Wraps text to a width without ever splitting a word or a Tamil cluster. */
function wrap(ctx: CanvasRenderingContext2D, text: string, width: number, lang = "ta"): string[] {
  const lines: string[] = [];
  let line = "";
  for (const word of pieces(text, lang)) {
    const next = line + word;
    if (ctx.measureText(next.trimEnd()).width > width && line) {
      lines.push(line);
      line = word;
    } else line = next;
  }
  if (line) lines.push(line);
  return lines.map((l) => l.trim());
}

/**
 * Draws a 1200×630 card on the leaf design. Waits for the self-hosted Tamil font; if it cannot
 * load, the card still renders in the system Tamil font. Throws if canvas is unavailable.
 */
export async function renderKuralCard(kural: Kural, quote: Quote | undefined): Promise<Blob> {
  await Promise.race([
    document.fonts?.load(`600 48px ${SERIF_TA}`, kural.l1),
    new Promise((r) => setTimeout(r, 1500)),
  ]).catch(() => undefined);
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("no canvas");

  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, "#cbf0f8");
  bg.addColorStop(0.55, "#aecbfa");
  bg.addColorStop(1, "#d7aefb");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  ctx.fillStyle = "#fbf3dc";
  ctx.beginPath();
  ctx.roundRect(60, 70, W - 120, H - 140, [40, 16, 40, 16]);
  ctx.fill();
  ctx.fillStyle = "#e9dcb6";
  for (const x of [W * 0.3, W * 0.7]) {
    ctx.beginPath();
    ctx.arc(x, 100, 9, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = "#2b3045";
  ctx.textBaseline = "alphabetic";
  ctx.font = `600 48px ${SERIF_TA}`;
  let y = 200;
  for (const line of [kural.l1, kural.l2].flatMap((l) => wrap(ctx, l, W - 220))) {
    ctx.fillText(line, 110, y);
    y += 74;
  }
  if (quote) {
    ctx.fillStyle = "#434b63";
    ctx.font = `400 26px ${fontFor(quote.lang)}`;
    const rtl = getLanguage(quote.lang)?.dir === "rtl";
    ctx.direction = rtl ? "rtl" : "ltr";
    ctx.textAlign = rtl ? "right" : "left";
    const all = wrap(ctx, quote.text, W - 240, quote.lang);
    const lines = all.slice(0, Math.max(0, Math.floor((H - 125 - y) / 40)));
    if (lines.length && lines.length < all.length) lines[lines.length - 1] += "…";
    for (const line of lines) {
      ctx.fillText(line, rtl ? W - 110 : 110, y + 6);
      y += 40;
    }
    ctx.direction = "ltr";
    if (quote.note) {
      ctx.textAlign = "right";
      ctx.font = `400 20px ${SANS}`;
      ctx.fillText(quote.note, W - 110, H - 100);
    }
    ctx.textAlign = "left";
  }
  ctx.fillStyle = "#2b3045";
  ctx.font = `600 24px ${SANS}`;
  ctx.fillText(`திருக்குறள் ${kural.n}  ·  ${new URL(SITE_URL).host}`, 110, H - 100);

  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("toBlob failed"))), "image/png"),
  );
}

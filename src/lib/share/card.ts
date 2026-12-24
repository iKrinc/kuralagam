"use client";

import { SITE_URL } from "@/lib/site";
import type { Kural } from "@/lib/data/schema";

const W = 1200;
const H = 630;
const SERIF_TA = '"Noto Serif Tamil Variable", "Noto Serif Tamil", serif';
const SANS = '"Atkinson Hyperlegible Next Variable", system-ui, sans-serif';

/** Word-wraps text to a width; works per word, so Tamil clusters are never split. */
function wrap(ctx: CanvasRenderingContext2D, text: string, width: number): string[] {
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(/\s+/u)) {
    const next = line ? `${line} ${word}` : word;
    if (ctx.measureText(next).width > width && line) {
      lines.push(line);
      line = word;
    } else line = next;
  }
  if (line) lines.push(line);
  return lines;
}

/**
 * Draws a 1200×630 card on the leaf design. Waits for the self-hosted Tamil font; if it cannot
 * load, the card still renders in the system Tamil font. Throws if canvas is unavailable.
 */
export async function renderKuralCard(kural: Kural, meaning: string | undefined): Promise<Blob> {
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
  if (meaning) {
    ctx.fillStyle = "#434b63";
    ctx.font = `400 26px ${SANS}`;
    for (const line of wrap(ctx, meaning, W - 220).slice(0, 3)) {
      y += 6;
      ctx.fillText(line, 110, y);
      y += 34;
    }
  }
  ctx.fillStyle = "#2b3045";
  ctx.font = `600 24px ${SANS}`;
  ctx.fillText(`திருக்குறள் ${kural.n}  ·  ${new URL(SITE_URL).host}`, 110, H - 100);

  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("toBlob failed"))), "image/png"),
  );
}

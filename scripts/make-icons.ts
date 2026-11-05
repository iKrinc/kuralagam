/**
 * Renders the PWA icons and the Open Graph image from the original leaf mark with Playwright's
 * Chromium (already a dev dependency), so no image library is needed. Output is committed.
 * Usage: pnpm exec tsx scripts/make-icons.ts
 */
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { chromium } from "@playwright/test";

const OUT = join(process.cwd(), "public");
mkdirSync(join(OUT, "icons"), { recursive: true });

const leaf = (size: number, pad: number) => `
<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 32 32">
  <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#cbf0f8"/><stop offset=".5" stop-color="#aecbfa"/><stop offset="1" stop-color="#d7aefb"/></linearGradient></defs>
  <rect width="32" height="32" fill="#fbf3dc"/>
  <g transform="translate(${pad} ${pad}) scale(${(32 - 2 * pad) / 32})">
    <rect x="2" y="9" width="28" height="14" rx="7" fill="url(#g)"/>
    <path d="M7 14.5h18M7 17.5h12" stroke="#2b3045" stroke-width="1.4" stroke-linecap="round" opacity=".75"/>
    <circle cx="10" cy="12" r="1" fill="#2b3045" opacity=".5"/><circle cx="22" cy="12" r="1" fill="#2b3045" opacity=".5"/>
  </g>
</svg>`;

const og = `<!doctype html><html><body style="margin:0;width:1200px;height:630px;display:grid;place-items:center;background:linear-gradient(135deg,#cbf0f8,#aecbfa 55%,#d7aefb);font-family:'Noto Serif Tamil',serif">
<div style="width:1040px;height:470px;background:#fbf3dc;border-radius:48px 18px 48px 18px;display:grid;place-content:center;gap:28px;text-align:center;color:#2b3045">
<div style="font-size:96px;font-weight:700">குறளகம்</div>
<div style="font-family:system-ui,sans-serif;font-size:40px;font-weight:600">Kuralagam · the Thirukkural for everyone</div>
<div style="font-family:system-ui,sans-serif;font-size:28px;color:#434b63">Read it, hear it, learn it — 1,330 couplets, many languages</div></div></body></html>`;

const browser = await chromium.launch();
const page = await browser.newPage();
const shots: [string, number, number][] = [
  ["icons/icon-192.png", 192, 2],
  ["icons/icon-512.png", 512, 2],
  ["icons/maskable-192.png", 192, 6],
  ["icons/maskable-512.png", 512, 6],
  ["icons/apple-touch-icon.png", 180, 3],
];
for (const [file, size, pad] of shots) {
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(`<body style="margin:0">${leaf(size, pad)}</body>`);
  await page.screenshot({ path: join(OUT, file), omitBackground: false });
}
await page.setViewportSize({ width: 1200, height: 630 });
await page.setContent(og);
await page.screenshot({ path: join(OUT, "og.png") });
await browser.close();
console.log("icons and og.png written");

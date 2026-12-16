/**
 * Local listen-and-tick review of the LibriVox recitation timings. Never part of the site.
 *   pnpm exec tsx scripts/audio-review.ts   →  http://127.0.0.1:4192
 * Plays each kural's stretch straight from the chapter MP3 (data/raw/librivox), lets the listener
 * nudge or set the start/end and mark it OK or Wrong; decisions go to data/audio/ta.review.json.
 * Security: binds to 127.0.0.1 only, checks the Host header (DNS rebinding) and, for writes, the
 * Origin and content type (cross-site requests); bodies are capped and validated with Zod.
 */
import { createReadStream, existsSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { join } from "node:path";
import { DecisionSchema, ReviewSchema, TimingsSchema, type Review } from "./lib/audio-data";

const ROOT = process.cwd();
const PORT = 4192;
const HOST = `127.0.0.1:${PORT}`;
const ALLOWED_HOSTS = new Set([HOST, `localhost:${PORT}`]);
const REVIEW_FILE = join(ROOT, "data", "audio", "ta.review.json");
const UI = join(ROOT, "scripts", "review");

const timings = TimingsSchema.parse(
  JSON.parse(readFileSync(join(ROOT, "data", "audio", "ta.timings.json"), "utf8")),
);
const review: Review = existsSync(REVIEW_FILE)
  ? ReviewSchema.parse(JSON.parse(readFileSync(REVIEW_FILE, "utf8")))
  : {};
const kurals = (
  JSON.parse(readFileSync(join(ROOT, "data", "canonical", "kurals.ta.json"), "utf8")) as {
    n: number;
    l1: string;
    l2: string;
  }[]
).map(({ n, l1, l2 }) => ({ n, l1, l2 }));
const chapters = (
  JSON.parse(readFileSync(join(ROOT, "data", "canonical", "structure.json"), "utf8")) as {
    chapters: { n: number; ta: string; en: string }[];
  }
).chapters.map(({ n, ta, en }) => ({ n, ta, en }));

const SECURITY = {
  "Content-Security-Policy":
    "default-src 'self'; media-src 'self'; style-src 'self'; script-src 'self'; frame-ancestors 'none'",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "no-referrer",
};
const STATIC: Record<string, [string, string]> = {
  "/": ["index.html", "text/html; charset=utf-8"],
  "/review.js": ["review.js", "text/javascript; charset=utf-8"],
  "/review.css": ["review.css", "text/css; charset=utf-8"],
};

function send(
  res: ServerResponse,
  status: number,
  body: string,
  type = "text/plain; charset=utf-8",
) {
  res.writeHead(status, { ...SECURITY, "Content-Type": type, "Cache-Control": "no-store" });
  res.end(body);
}

/** Chapter MP3 with HTTP Range support, so the browser can seek. */
function sendMp3(req: IncomingMessage, res: ServerResponse, ch: number) {
  const file = join(ROOT, "data", "raw", "librivox", `${String(ch).padStart(3, "0")}.mp3`);
  if (!existsSync(file)) return send(res, 404, "recording not downloaded");
  const size = statSync(file).size;
  const m = /^bytes=(\d*)-(\d*)$/u.exec(req.headers.range ?? "");
  const head = { ...SECURITY, "Content-Type": "audio/mpeg", "Accept-Ranges": "bytes" };
  if (!m) {
    res.writeHead(200, { ...head, "Content-Length": size });
    return createReadStream(file).pipe(res);
  }
  const start = m[1] ? Number(m[1]) : Math.max(0, size - Number(m[2]));
  const end = m[1] && m[2] ? Math.min(Number(m[2]), size - 1) : size - 1;
  if (start > end || start >= size) {
    res.writeHead(416, { ...head, "Content-Range": `bytes */${size}` });
    return res.end();
  }
  res.writeHead(206, {
    ...head,
    "Content-Range": `bytes ${start}-${end}/${size}`,
    "Content-Length": end - start + 1,
  });
  createReadStream(file, { start, end }).pipe(res);
}

async function readBody(req: IncomingMessage, limit = 2048): Promise<string> {
  let body = "";
  for await (const chunk of req) {
    body += chunk;
    if (body.length > limit) throw new Error("body too large");
  }
  return body;
}

async function saveDecision(req: IncomingMessage, res: ServerResponse, n: number) {
  const origin = req.headers.origin ?? "";
  if (!ALLOWED_HOSTS.has(origin.replace(/^http:\/\//u, ""))) return send(res, 403, "bad origin");
  if (!(req.headers["content-type"] ?? "").startsWith("application/json"))
    return send(res, 415, "json only");
  if (!timings.kurals[n]) return send(res, 404, "no such kural");
  try {
    const raw = JSON.parse(await readBody(req)) as unknown;
    const parsed = DecisionSchema.safeParse(raw);
    if (!parsed.success) return send(res, 400, parsed.error.issues[0]?.message ?? "invalid");
    review[n] = parsed.data;
    writeFileSync(REVIEW_FILE, `${JSON.stringify(review, null, 1)}\n`);
    send(res, 200, "{}", "application/json");
  } catch {
    send(res, 400, "invalid");
  }
}

const server = createServer((req, res) => {
  if (!ALLOWED_HOSTS.has(req.headers.host ?? "")) return send(res, 421, "wrong host");
  const url = new URL(req.url ?? "/", `http://${HOST}`);
  const mp3 = /^\/mp3\/(\d{1,3})$/u.exec(url.pathname);
  const decision = /^\/api\/decision\/(\d{1,4})$/u.exec(url.pathname);
  if (req.method === "GET" && STATIC[url.pathname]) {
    const [file, type] = STATIC[url.pathname]!;
    return send(res, 200, readFileSync(join(UI, file), "utf8"), type);
  }
  if (req.method === "GET" && url.pathname === "/api/data")
    return send(
      res,
      200,
      JSON.stringify({ timings, review, kurals, chapters }),
      "application/json",
    );
  if (req.method === "GET" && mp3) return sendMp3(req, res, Number(mp3[1]));
  if (req.method === "POST" && decision) return void saveDecision(req, res, Number(decision[1]));
  send(res, 404, "not found");
});
server.listen(PORT, "127.0.0.1", () => console.log(`Audio review: http://${HOST}`));

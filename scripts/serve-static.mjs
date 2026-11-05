// Minimal, dependency-free static server for the `out/` export (used by Playwright and `pnpm start`).
// Resolves /path → /path.html → /path/index.html, and serves 404.html otherwise.
import { createServer } from "node:http";
import { readFileSync } from "node:fs";
import { readFile, stat } from "node:fs/promises";
import { extname, join, normalize, resolve, sep } from "node:path";

const root = resolve(process.argv[2] ?? "out");

// Apply the generated "/*" header block from out/_headers, so local tests see production headers.
function globalHeaders() {
  try {
    const text = readFileSync(join(root, "_headers"), "utf8");
    const block = text.split(/\n\n/u).find((b) => b.startsWith("/*"));
    const pairs = (block ?? "")
      .split("\n")
      .slice(1)
      .map((line) => {
        const at = line.indexOf(":");
        return at > 0 ? [line.slice(0, at).trim(), line.slice(at + 1).trim()] : null;
      })
      .filter(Boolean);
    return Object.fromEntries(pairs);
  } catch {
    return {};
  }
}
const HEADERS = globalHeaders();
// Plain-http localhost cannot honour HTTPS upgrades; everything else in the CSP is kept as shipped.
if (HEADERS["Content-Security-Policy"]) {
  HEADERS["Content-Security-Policy"] = HEADERS["Content-Security-Policy"].replace(
    /;\s*upgrade-insecure-requests/u,
    "",
  );
}
const port = Number(process.argv[3] ?? 4173);

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".webmanifest": "application/manifest+json",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
  ".txt": "text/plain; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
};

async function isFile(path) {
  try {
    return (await stat(path)).isFile();
  } catch {
    return false;
  }
}

async function resolvePath(urlPath) {
  const clean = normalize(decodeURIComponent(urlPath.split("?")[0] ?? "/"));
  const base = join(root, clean);
  if (!base.startsWith(root + sep) && base !== root) return null;
  for (const candidate of [base, `${base}.html`, join(base, "index.html")]) {
    if (await isFile(candidate)) return candidate;
  }
  return null;
}

createServer(async (req, res) => {
  const file = await resolvePath(req.url ?? "/");
  const target = file ?? join(root, "404.html");
  try {
    const body = await readFile(target);
    res.writeHead(file ? 200 : 404, {
      ...HEADERS,
      "Strict-Transport-Security": "max-age=0",
      "Content-Type": TYPES[extname(target)] ?? "application/octet-stream",
    });
    res.end(body);
  } catch {
    res.writeHead(404, { "Content-Type": "text/plain" });
    res.end("Not found");
  }
}).listen(port, () => console.log(`Serving ${root} on http://localhost:${port}`));

/**
 * Downloads the pinned Tamil text sources into data/raw/<source>/ (git-ignored, untrusted).
 * Everything fetched here is parsed as data only, never executed.
 * Usage: pnpm fetch:sources
 */
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { PROJECT_MADURAI, TK120404, USER_AGENT, WIKISOURCE } from "./sources.config";

const RAW = join(process.cwd(), "data", "raw");

function freshDir(name: string): string {
  const dir = join(RAW, name);
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  return dir;
}

function git(args: string[], cwd: string): string {
  return execFileSync("git", args, { cwd, encoding: "utf8" }).trim();
}

function fetchTk120404(): void {
  const dir = freshDir(TK120404.id);
  git(["init", "-q"], dir);
  git(["remote", "add", "origin", TK120404.repo], dir);
  git(["fetch", "-q", "--depth", "1", "origin", TK120404.sha], dir);
  git(["checkout", "-q", "FETCH_HEAD"], dir);
  const head = git(["rev-parse", "HEAD"], dir);
  if (head !== TK120404.sha) throw new Error(`tk120404 pin mismatch: ${head}`);
  console.log(`tk120404 @ ${head}`);
}

async function get(url: URL | string): Promise<Response> {
  for (let attempt = 1; ; attempt++) {
    const res = await fetch(url, { headers: { "User-Agent": USER_AGENT } });
    if (res.ok) return res;
    if (attempt >= 3) throw new Error(`${res.status} for ${String(url)}`);
    await new Promise((r) => setTimeout(r, 1000 * 2 ** attempt));
  }
}

async function fetchProjectMadurai(): Promise<void> {
  const dir = freshDir(PROJECT_MADURAI.id);
  const body = Buffer.from(await (await get(PROJECT_MADURAI.url)).arrayBuffer());
  writeFileSync(join(dir, "pmuni0001.html"), body);
  const sha256 = createHash("sha256").update(body).digest("hex");
  writeFileSync(
    join(dir, "manifest.json"),
    JSON.stringify(
      { url: PROJECT_MADURAI.url, sha256, retrieved: new Date().toISOString() },
      null,
      2,
    ),
  );
  console.log(`projectmadurai sha256 ${sha256}`);
}

function apiUrl(params: Record<string, string>): URL {
  const u = new URL(WIKISOURCE.api);
  for (const [k, v] of Object.entries({ format: "json", formatversion: "2", ...params }))
    u.searchParams.set(k, v);
  return u;
}

async function fetchWikisource(): Promise<void> {
  const dir = freshDir(WIKISOURCE.id);
  const list = (await (
    await get(
      apiUrl({
        action: "query",
        list: "allpages",
        apprefix: `${WIKISOURCE.root}/`,
        apnamespace: "0",
        aplimit: "500",
      }),
    )
  ).json()) as {
    query: { allpages: { title: string }[] };
  };
  const pages: { title: string; revid: number; file: string }[] = [];
  for (const [i, { title }] of list.query.allpages.entries()) {
    const j = (await (
      await get(apiUrl({ action: "parse", page: title, prop: "text|revid" }))
    ).json()) as {
      parse: { revid: number; text: string };
    };
    const file = `${String(i).padStart(3, "0")}.html`;
    writeFileSync(join(dir, file), j.parse.text);
    pages.push({ title, revid: j.parse.revid, file });
    await new Promise((r) => setTimeout(r, 150));
  }
  writeFileSync(
    join(dir, "manifest.json"),
    JSON.stringify({ root: WIKISOURCE.root, retrieved: new Date().toISOString(), pages }, null, 2),
  );
  console.log(`wikisource ${pages.length} chapter pages`);
}

mkdirSync(RAW, { recursive: true });
if (!existsSync(join(RAW, ".gitkeep")))
  writeFileSync(
    join(RAW, "README.txt"),
    "Untrusted downloads. Parsed as data only. Git-ignored.\n",
  );
fetchTk120404();
await fetchProjectMadurai();
await fetchWikisource();

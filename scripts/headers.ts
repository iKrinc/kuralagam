/** Writes vercel.json and public/_headers from scripts/lib/headers.ts so they cannot drift. */
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { netlifyHeaders, vercelConfig } from "./lib/headers";

const root = process.cwd();
writeFileSync(join(root, "vercel.json"), `${JSON.stringify(vercelConfig(), null, 2)}\n`);
writeFileSync(join(root, "public", "_headers"), netlifyHeaders());
console.log("wrote vercel.json and public/_headers");

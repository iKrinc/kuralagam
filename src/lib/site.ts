/** Where the site is actually served. Canonical links, the sitemap, share previews and image cards
 * use it, so change it only once a new domain is live (docs/DEPLOY.md). No trailing slash. */
export const SITE_URL = "https://kuralagam.vercel.app";
export const REPO_URL = "https://github.com/iKrinc/kuralagam";

/** Only same-origin paths and https: URLs are ever rendered as links (CLAUDE.md §10). */
export function isSafeHref(href: string): boolean {
  if (href.startsWith("/") && !href.startsWith("//")) return true;
  try {
    return new URL(href).protocol === "https:";
  } catch {
    return false;
  }
}

export const SITE_URL = "https://kuralagam.app";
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

"use client";

/** Copies text; returns false when neither the Clipboard API nor execCommand works (caller shows a select-and-copy field). */
export async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* fall through */
  }
  try {
    const area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand("copy");
    area.remove();
    return ok;
  } catch {
    return false;
  }
}

export type ShareResult = "shared" | "copied" | "cancelled" | "failed";

/** Native Web Share, falling back to copying the link (CLAUDE.md §11). */
export async function shareLink(data: {
  title: string;
  text: string;
  url: string;
}): Promise<ShareResult> {
  if (typeof navigator.share === "function") {
    try {
      await navigator.share(data);
      return "shared";
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return "cancelled";
    }
  }
  return (await copyText(data.url)) ? "copied" : "failed";
}

/** A meaning to share, with its "Written with AI" note so the label travels with the text. */
export type Quote = { text: string; lang: string; note?: string };

export function kuralAsText(k: { n: number; l1: string; l2: string }, quote?: Quote): string {
  const meaning = quote ? `\n${quote.text}${quote.note ? ` (${quote.note})` : ""}` : "";
  return [`${k.l1}`, `${k.l2}`, meaning, `\n— திருக்குறள் ${k.n} · Kuralagam`]
    .filter(Boolean)
    .join("\n");
}

"use client";

import { Sheet } from "./Sheet";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useT } from "@/lib/i18n/use-t";

const isTyping = (el: Element | null) =>
  !!el && el.matches("input, textarea, select, [contenteditable='true']");

const SHORTCUTS: [string, string][] = [
  ["/", "Focus search"],
  ["← →", "Previous / next kural"],
  ["Space", "Play or pause (on an audio button)"],
  ["?", "Show this help"],
  ["Esc", "Close dialogs and menus"],
];

/** Global keys (CLAUDE.md §9.3): "/" focuses search (or opens it), "?" shows this help. */
export function KeyboardShortcuts() {
  const { t } = useT();
  const router = useRouter();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (
        e.defaultPrevented ||
        e.ctrlKey ||
        e.metaKey ||
        e.altKey ||
        isTyping(document.activeElement)
      )
        return;
      if (e.key === "/") {
        e.preventDefault();
        const input = document.querySelector<HTMLInputElement>("[data-search-input]");
        if (input) input.focus();
        else router.push("/search");
      } else if (e.key === "?") {
        e.preventDefault();
        setOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [router]);

  return (
    <Sheet title={t("shortcuts.title")} open={open} onOpenChange={setOpen}>
      {(close) => (
        <div className="p-4">
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2">
            {SHORTCUTS.map(([key, label]) => (
              <div key={key} className="contents">
                <dt>
                  <kbd className="rounded-md border border-line bg-bg px-2 py-0.5 font-semibold">
                    {key}
                  </kbd>
                </dt>
                <dd lang="en">{label}</dd>
              </div>
            ))}
          </dl>
          <button
            type="button"
            onClick={close}
            className="tap mt-4 rounded-full bg-periwinkle px-5 font-semibold text-ink"
          >
            {t("shortcuts.close")}
          </button>
        </div>
      )}
    </Sheet>
  );
}

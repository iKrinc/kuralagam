"use client";

import { Dialog } from "radix-ui";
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
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-ink/30" />
        <Dialog.Content className="fixed start-1/2 top-1/2 z-50 w-[min(92vw,26rem)] -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-line bg-surface p-5 text-ink shadow-lg rtl:translate-x-1/2">
          <Dialog.Title className="mb-3 font-semibold" style={{ fontSize: "var(--step-1)" }}>
            {t("shortcuts.title")}
          </Dialog.Title>
          <Dialog.Description className="sr-only">{t("shortcuts.title")}</Dialog.Description>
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
          <Dialog.Close className="tap mt-4 rounded-full bg-periwinkle px-5 font-semibold text-ink">
            {t("shortcuts.close")}
          </Dialog.Close>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

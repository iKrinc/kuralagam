"use client";

import { useEffect, useSyncExternalStore } from "react";

/** Minimal toast store: one polite live region, auto-dismiss, no layout shift. */
type Toast = { id: number; text: string; lang?: string };
let toasts: Toast[] = [];
let nextId = 1;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
const EMPTY: Toast[] = [];

export function toast(text: string, lang?: string): void {
  if (toasts.some((t) => t.text === text)) return;
  toasts = [...toasts, { id: nextId++, text, lang }].slice(-3);
  emit();
}

function dismiss(id: number): void {
  toasts = toasts.filter((t) => t.id !== id);
  emit();
}

export function Toaster() {
  const list = useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => toasts,
    () => EMPTY,
  );

  useEffect(() => {
    if (list.length === 0) return;
    const oldest = list[0]!;
    const timer = window.setTimeout(() => dismiss(oldest.id), 5000);
    return () => window.clearTimeout(timer);
  }, [list]);

  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 bottom-24 z-50 flex flex-col items-center gap-2 px-4 md:bottom-6"
    >
      {list.map((t) => (
        <p
          key={t.id}
          lang={t.lang}
          className="pointer-events-auto max-w-md rounded-2xl border border-line bg-surface px-4 py-3 text-ink shadow-lg"
        >
          {t.text}
        </p>
      ))}
    </div>
  );
}

"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { KURAL_COUNT } from "@/lib/data/constants";
import { useT } from "@/lib/i18n/use-t";
import { lastReadStore } from "@/lib/storage/library";
import { Icon } from "@/components/ui/Icon";

const isTyping = (el: Element | null) =>
  !!el &&
  (el.matches("input, textarea, select, [contenteditable='true']") ||
    !!el.closest("[role='dialog'], [data-radix-popper-content-wrapper]"));

/** Previous/next kural: links, ←/→ keys, and horizontal swipe on the poem. Also records "last read". */
export function KuralPager({ n, swipeTarget }: { n: number; swipeTarget?: string }) {
  const { t } = useT();
  const router = useRouter();
  const prev = n > 1 ? n - 1 : null;
  const next = n < KURAL_COUNT ? n + 1 : null;
  const touch = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    lastReadStore.set({ n, at: Date.now() });
    if (next) router.prefetch(`/kural/${next}`);
  }, [n, next, router]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (
        e.defaultPrevented ||
        e.altKey ||
        e.ctrlKey ||
        e.metaKey ||
        isTyping(document.activeElement)
      )
        return;
      if (e.key === "ArrowLeft" && prev) router.push(`/kural/${prev}`);
      if (e.key === "ArrowRight" && next) router.push(`/kural/${next}`);
    };
    window.addEventListener("keydown", onKey);
    const target = swipeTarget ? document.getElementById(swipeTarget) : null;
    const onStart = (e: TouchEvent) => {
      const p = e.touches[0];
      touch.current = p ? { x: p.clientX, y: p.clientY } : null;
    };
    const onEnd = (e: TouchEvent) => {
      const start = touch.current;
      const p = e.changedTouches[0];
      touch.current = null;
      if (!start || !p) return;
      const dx = p.clientX - start.x;
      if (Math.abs(dx) < 60 || Math.abs(p.clientY - start.y) > Math.abs(dx) * 0.6) return;
      const rtl = document.dir === "rtl";
      const goNext = rtl ? dx > 0 : dx < 0;
      if (goNext && next) router.push(`/kural/${next}`);
      if (!goNext && prev) router.push(`/kural/${prev}`);
    };
    target?.addEventListener("touchstart", onStart, { passive: true });
    target?.addEventListener("touchend", onEnd, { passive: true });
    return () => {
      window.removeEventListener("keydown", onKey);
      target?.removeEventListener("touchstart", onStart);
      target?.removeEventListener("touchend", onEnd);
    };
  }, [prev, next, router, swipeTarget]);

  const cls =
    "tap inline-flex items-center gap-1 rounded-full border border-line bg-surface px-4 text-ink no-underline hover:bg-sky";
  return (
    <nav
      aria-label={t("kural.keyboardHint")}
      className="no-print flex items-center justify-between gap-2"
      data-keep-focus
    >
      {prev ? (
        <Link href={`/kural/${prev}`} className={cls} rel="prev">
          <Icon name="chevron-left" />
          {t("kural.prev")} <span className="text-ink-muted">{prev}</span>
        </Link>
      ) : (
        <span />
      )}
      {next ? (
        <Link href={`/kural/${next}`} className={cls} rel="next">
          <span className="text-ink-muted">{next}</span> {t("kural.next")}
          <Icon name="chevron-right" />
        </Link>
      ) : null}
    </nav>
  );
}

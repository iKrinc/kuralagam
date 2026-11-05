"use client";

import Link from "next/link";
import { useT } from "@/lib/i18n/use-t";

/** Route error boundary: friendly text and recovery, never a stack trace (CLAUDE.md §11). */
export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  const { t } = useT();
  return (
    <div className="mx-auto grid max-w-xl gap-4 py-8">
      <h1 className="font-semibold" style={{ fontSize: "var(--step-3)" }}>
        {t("error.title")}
      </h1>
      <p>{t("error.body")}</p>
      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          onClick={reset}
          className="tap rounded-full bg-periwinkle px-5 font-semibold text-ink"
        >
          {t("error.retry")}
        </button>
        <Link
          href="/"
          className="tap inline-flex items-center rounded-full border border-line px-5 text-ink no-underline"
        >
          {t("error.home")}
        </Link>
      </div>
    </div>
  );
}

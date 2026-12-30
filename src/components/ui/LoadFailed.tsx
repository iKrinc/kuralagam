"use client";

import { useT } from "@/lib/i18n/use-t";

/** Shown when data could not be loaded after retries (CLAUDE.md §11): never a dead end. */
export function LoadFailed({ onRetry }: { onRetry: () => void }) {
  const { t } = useT();
  return (
    <p role="alert" className="rounded-lg bg-blush/60 px-3 py-2 text-ink">
      {t("data.failed")}{" "}
      <button type="button" onClick={onRetry} className="tap font-semibold text-ring underline">
        {t("meaning.retry")}
      </button>
    </p>
  );
}

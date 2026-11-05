"use client";

import { useEffect, useState } from "react";
import { useMeaningIndex } from "@/lib/data/use-meaning-languages";
import { useT } from "@/lib/i18n/use-t";
import { getLanguage } from "@/lib/languages";
import { canDownload, downloadPack, isPackDownloaded, packUrls } from "@/lib/offline/packs";
import { Icon } from "@/components/ui/Icon";

type Status =
  | { kind: "idle" }
  | { kind: "busy"; done: number; total: number }
  | { kind: "done" }
  | { kind: "failed" };

/** "Download for offline" per language (CLAUDE.md §9.2 P1); hidden where the Cache API is missing. */
export function OfflinePacks() {
  const { t } = useT();
  const index = useMeaningIndex();
  const [status, setStatus] = useState<Record<string, Status>>({});
  const supported = typeof window !== "undefined" && canDownload();

  useEffect(() => {
    if (!index || !canDownload()) return;
    let live = true;
    Promise.all(
      Object.entries(index).map(
        async ([lang, v]) => [lang, await isPackDownloaded(lang, v.chapters)] as const,
      ),
    )
      .then(
        (pairs) =>
          live &&
          setStatus(
            Object.fromEntries(
              pairs.filter(([, d]) => d).map(([l]) => [l, { kind: "done" } as Status]),
            ),
          ),
      )
      .catch(() => undefined);
    return () => {
      live = false;
    };
  }, [index]);

  if (!supported || !index) return null;

  const start = async (lang: string, chapters: number[]) => {
    setStatus((s) => ({ ...s, [lang]: { kind: "busy", done: 0, total: 1 } }));
    const ok = await downloadPack(packUrls(lang, chapters), (done, total) =>
      setStatus((s) => ({ ...s, [lang]: { kind: "busy", done, total } })),
    );
    setStatus((s) => ({ ...s, [lang]: ok ? { kind: "done" } : { kind: "failed" } }));
  };

  return (
    <section aria-labelledby="offline-packs" className="grid gap-3">
      <h2 id="offline-packs" className="font-semibold" style={{ fontSize: "var(--step-2)" }}>
        {t("offline.download")}
      </h2>
      <ul className="grid gap-2">
        {Object.entries(index).map(([lang, v]) => {
          const l = getLanguage(lang);
          const st = status[lang] ?? { kind: "idle" };
          const name = l?.nativeName ?? lang;
          return (
            <li
              key={lang}
              className="card flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-card)] border border-line bg-surface px-4 py-2"
            >
              <span lang={lang} className="font-semibold">
                {name}
              </span>
              <span aria-live="polite" className="text-ink-muted">
                {st.kind === "busy"
                  ? t("offline.downloading", { language: name, done: st.done, total: st.total })
                  : st.kind === "done"
                    ? t("offline.downloaded", { language: name })
                    : st.kind === "failed"
                      ? t("offline.downloadFailed")
                      : null}
              </span>
              {st.kind === "idle" || st.kind === "failed" ? (
                <button
                  type="button"
                  onClick={() => void start(lang, v.chapters)}
                  className="tap inline-flex items-center gap-2 rounded-full border border-line bg-surface px-4 text-ink hover:bg-sky"
                >
                  <Icon name="download" />
                  <span className="sr-only">{name}: </span>
                  {t("offline.download")}
                </button>
              ) : null}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

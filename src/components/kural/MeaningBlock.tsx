"use client";

import { useCallback, useEffect, useState } from "react";
import { loadMeanings, prefetchMeanings } from "@/lib/data/client";
import type { Meaning, Source } from "@/lib/data/schema";
import { useT } from "@/lib/i18n/use-t";
import { getLanguage } from "@/lib/languages";
import { MeaningAudioButton } from "@/components/audio/MeaningAudioButton";
import { SourceBadge } from "./SourceBadge";

type State =
  | { status: "loading" }
  | { status: "ready"; meaning: Meaning }
  | { status: "missing" }
  | { status: "failed" };

/**
 * One language's meaning with the fallback chain (CLAUDE.md §11): fetch with retries → (service
 * worker cache) → English with "not yet available" or "couldn't load, retry".
 */
export function MeaningBlock({
  lang,
  n,
  chapter,
  english,
  sources,
}: {
  lang: string;
  n: number;
  chapter: number;
  english: Meaning | undefined;
  sources: Source[];
}) {
  const { t } = useT();
  const language = getLanguage(lang);
  const [attempt, setAttempt] = useState(0);
  // Results are keyed by their inputs; a stale or missing key simply renders as "loading".
  const key = `${lang}:${n}:${attempt}`;
  const [result, setResult] = useState<{ key: string; state: State } | null>(null);
  const isLocal = lang === "en" && !!english;

  useEffect(() => {
    if (isLocal) return;
    let live = true;
    loadMeanings(lang, chapter)
      .then((list) => {
        if (!live) return;
        const found = list?.find((m) => m.n === n);
        setResult({
          key,
          state: found ? { status: "ready", meaning: found } : { status: "missing" },
        });
        if (found) prefetchMeanings(lang, chapter + 1);
      })
      .catch(() => live && setResult({ key, state: { status: "failed" } }));
    return () => {
      live = false;
    };
  }, [lang, n, chapter, key, isLocal]);

  const state: State =
    isLocal && english
      ? { status: "ready", meaning: english }
      : result?.key === key
        ? result.state
        : { status: "loading" };
  const retry = useCallback(() => setAttempt((a) => a + 1), []);
  const name = language?.nativeName ?? lang;

  if (state.status === "ready") {
    return (
      <div>
        <p
          lang={lang}
          dir={language?.dir ?? "ltr"}
          className="text-ink"
          style={{ fontSize: "var(--step-1)", lineHeight: language?.dir === "rtl" ? 1.9 : 1.7 }}
        >
          {state.meaning.text}
        </p>
        <MeaningAudioButton n={n} text={state.meaning.text} lang={lang} />
        <SourceBadge
          source={sources.find((s) => s.id === state.meaning.src)}
          language={language}
          n={n}
        />
      </div>
    );
  }

  const fallback = english ? (
    <div className="mt-2">
      <p lang="en" className="text-ink" style={{ fontSize: "var(--step-1)" }}>
        {english.text}
      </p>
      <SourceBadge
        source={sources.find((s) => s.id === english.src)}
        language={getLanguage("en")}
        n={n}
      />
    </div>
  ) : null;

  if (state.status === "loading") {
    return (
      <p className="min-h-16 text-ink-muted" aria-busy="true">
        {t("meaning.loading", { language: name })}
      </p>
    );
  }
  return (
    <div>
      <p className="rounded-lg bg-blush/60 px-3 py-2 text-ink">
        {state.status === "missing"
          ? t("meaning.notAvailable", { language: name })
          : t("meaning.loadFailed", { language: name })}{" "}
        {state.status === "failed" ? (
          <button type="button" onClick={retry} className="tap font-semibold text-ring underline">
            {t("meaning.retry")}
          </button>
        ) : null}
      </p>
      {fallback}
    </div>
  );
}

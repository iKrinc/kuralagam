"use client";

import type { Meaning, Source } from "@/lib/data/schema";
import { useMeaningIndex, useMeaningLanguages } from "@/lib/data/use-meaning-languages";
import { useT } from "@/lib/i18n/use-t";
import { getLanguage } from "@/lib/languages";
import { LanguagePicker } from "@/components/language/LanguagePicker";
import { MeaningBlock } from "./MeaningBlock";

/**
 * Meanings in up to three languages side by side. Pre-rendered HTML carries the English plain
 * meaning (passed from the server), so crawlers and no-JS readers always get content.
 */
export function MeaningPanel({
  n,
  chapter,
  english,
  sources,
}: {
  n: number;
  chapter: number;
  english: Meaning | undefined;
  sources: Source[];
}) {
  const { t } = useT();
  const langs = useMeaningLanguages();
  const index = useMeaningIndex();
  const available = new Set(Object.keys(index ?? { en: null }));
  const cols = langs.length >= 3 ? "lg:grid-cols-3" : langs.length === 2 ? "lg:grid-cols-2" : "";
  return (
    <section
      aria-labelledby="meaning-heading"
      className="card rounded-[var(--radius-card)] border border-line bg-surface p-5 sm:p-6"
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 id="meaning-heading" className="font-semibold" style={{ fontSize: "var(--step-2)" }}>
          {t("meaning.title")}
        </h2>
        <LanguagePicker selected={langs} available={available} />
      </div>
      <div className={`grid gap-6 ${cols}`}>
        {langs.map((lang) => (
          <article
            key={lang}
            aria-label={getLanguage(lang)?.englishName ?? lang}
            className={langs.length > 1 ? "border-t border-line pt-4 lg:border-t-0 lg:pt-0" : ""}
          >
            {langs.length > 1 ? (
              <h3 lang={lang} className="mb-1 font-semibold text-ink-muted">
                {getLanguage(lang)?.nativeName}
              </h3>
            ) : null}
            <MeaningBlock lang={lang} n={n} chapter={chapter} english={english} sources={sources} />
          </article>
        ))}
      </div>
    </section>
  );
}

"use client";

import { useEffect } from "react";
import type { Kural, Meaning } from "@/lib/data/schema";
import { useT } from "@/lib/i18n/use-t";
import { getLanguage } from "@/lib/languages";
import { bell } from "@/lib/sound/engine";
import { ReadAcross } from "./ReadAcross";

/** Bind (கட்டு): the restored leaf is tied to its meaning with a cord, and a small bell rings. */
export function BindCard({
  kural,
  meaning,
  lang,
  onNext,
  last,
}: {
  kural: Kural;
  meaning: Meaning | undefined;
  lang: string;
  onNext: () => void;
  last: boolean;
}) {
  const { t } = useT();
  const language = getLanguage(lang);
  useEffect(() => bell(), []);
  return (
    <div className="rise grid gap-5">
      <figure className="olai px-10 py-6 sm:px-16">
        <span aria-hidden="true" className="olai-hole start-3 sm:start-5" />
        <span aria-hidden="true" className="olai-hole end-3 sm:end-5" />
        <blockquote
          lang="ta"
          className="m-0 font-poem text-ink"
          style={{ fontSize: "var(--step-2)", lineHeight: 1.8 }}
        >
          <span className="block">{kural.l1}</span>
          <span className="block">{kural.l2}</span>
        </blockquote>
      </figure>
      <svg viewBox="0 0 220 40" className="mx-auto h-8 w-56" aria-hidden="true">
        <path
          className="cord"
          d="M10 6 C 60 40, 160 40, 210 6"
          fill="none"
          stroke="var(--kumkum)"
          strokeWidth="3"
          strokeLinecap="round"
        />
      </svg>
      <section
        aria-label={t("craft.bind")}
        className="card rounded-[var(--radius-card)] border border-line bg-surface p-5"
      >
        <p className="mb-1 font-semibold text-ink-muted">
          {t("kural.label", { n: kural.n })} · {t("meaning.title")}
        </p>
        <p
          lang={meaning?.src.endsWith("-en") ? "en" : lang}
          dir={language?.dir}
          className="text-ink"
          style={{ fontSize: "var(--step-1)" }}
        >
          {meaning?.text}
        </p>
      </section>
      <ReadAcross kural={kural} lang={lang} />
      <button
        type="button"
        onClick={onNext}
        className="tap mx-auto rounded-full bg-kumkum px-8 font-semibold text-surface"
      >
        {last ? t("craft.finish") : t("craft.next")}
      </button>
    </div>
  );
}

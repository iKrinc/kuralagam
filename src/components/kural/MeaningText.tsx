"use client";

import { isAiMeaning, meaningLang } from "@/lib/data/meaning";
import type { Meaning } from "@/lib/data/schema";
import { useT } from "@/lib/i18n/use-t";
import { getLanguage } from "@/lib/languages";

/** Meaning text with its real language, direction and enough line height for vowel signs. */
export function MeaningText({
  meaning,
  lang,
  className = "",
}: {
  meaning: Meaning;
  lang: string;
  className?: string;
}) {
  const shown = meaningLang(meaning, lang);
  const dir = getLanguage(shown)?.dir ?? "ltr";
  return (
    <p
      lang={shown}
      dir={dir}
      className={`text-ink ${className}`}
      style={{ lineHeight: dir === "rtl" ? 1.9 : 1.8 }}
    >
      {meaning.text}
    </p>
  );
}

/** The text plus a short "Written with AI" label, for places without the full SourceBadge. */
export function LabelledMeaning(props: { meaning: Meaning; lang: string; className?: string }) {
  const { t, lang } = useT();
  return (
    <>
      <MeaningText {...props} />
      {isAiMeaning(props.meaning) ? (
        <span
          lang={lang}
          title={t("meaning.aiExplain")}
          className="chip mt-2 inline-block rounded-full bg-lavender/70 px-2.5 py-0.5 text-ink"
          style={{ fontSize: "var(--step--1)" }}
        >
          {t("meaning.aiLabel")}
        </span>
      ) : null}
    </>
  );
}

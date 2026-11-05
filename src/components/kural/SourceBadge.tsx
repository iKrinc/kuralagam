"use client";

import type { Source } from "@/lib/data/schema";
import { useT } from "@/lib/i18n/use-t";
import type { Language } from "@/lib/languages";
import { REPO_URL } from "@/lib/site";

/** Honest provenance under every meaning (CLAUDE.md §3.2): source, method, quality, report link. */
export function SourceBadge({
  source,
  language,
  n,
}: {
  source: Source | undefined;
  language: Language | undefined;
  n: number;
}) {
  const { t } = useT();
  if (!source) return null;
  const isAi = source.method !== "human";
  const experimental = source.quality === "experimental" || language?.quality === "experimental";
  const issue = new URL(`${REPO_URL}/issues/new`);
  issue.searchParams.set("title", `Meaning issue: kural ${n} (${language?.code ?? source.lang})`);
  issue.searchParams.set("labels", "meaning");
  issue.searchParams.set(
    "body",
    `Kural: ${n}\nLanguage: ${language?.code ?? source.lang}\nSource id: ${source.id}\n\nWhat is wrong, and what should it say?\n`,
  );
  return (
    <div
      className="mt-2 flex flex-wrap items-center gap-2 text-ink-muted"
      style={{ fontSize: "var(--step--1)" }}
    >
      <span>
        {t("meaning.source")}: {source.work} · {source.license}
      </span>
      {isAi ? (
        <span
          className="chip rounded-full bg-lavender/70 px-2.5 py-0.5 text-ink"
          title={t("meaning.aiExplain")}
        >
          {t("meaning.aiLabel")}
        </span>
      ) : null}
      {experimental ? (
        <span className="chip rounded-full bg-blush px-2.5 py-0.5 text-ink">
          {t("meaning.experimental")}
        </span>
      ) : null}
      <a
        href={issue.toString()}
        target="_blank"
        rel="noopener noreferrer"
        className="tap inline-flex items-center"
      >
        {t("meaning.report")}
      </a>
    </div>
  );
}

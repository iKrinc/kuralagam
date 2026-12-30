"use client";

import { useState } from "react";
import { words } from "@/lib/data/text";
import { useMeaningLanguages } from "@/lib/data/use-meaning-languages";
import { useT } from "@/lib/i18n/use-t";
import { markKnown, useProgress } from "@/lib/storage/progress";
import { KuralLeaf } from "@/components/kural/KuralLeaf";
import { LabelledMeaning } from "@/components/kural/MeaningText";
import { LoadFailed } from "@/components/ui/LoadFailed";
import { ChapterSelect } from "./ChapterSelect";
import { pickIndex, useChapterData } from "./useChapterData";

type Mode = "hideTamil" | "hideMeaning" | "hideWord";
const MODES: Mode[] = ["hideTamil", "hideMeaning", "hideWord"];
const BTN =
  "tap inline-flex items-center rounded-full border border-line bg-surface px-4 text-ink hover:bg-sky";

export function StudyView({
  chapters,
}: {
  chapters: { n: number; ta: string; en: string; paal: number }[];
}) {
  const { t, lang: uiLang } = useT();
  const [lang] = useMeaningLanguages();
  const [chapter, setChapter] = useState(1);
  const [mode, setMode] = useState<Mode>("hideMeaning");
  const [card, setCard] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const { data, failed, retry } = useChapterData(chapter, lang ?? "en");
  const progress = useProgress();
  const known = progress[String(chapter)] ?? [];
  const kural = data?.kurals[card];
  const meaning = kural ? data?.meanings.get(kural.n) : undefined;
  const hiddenWord = kural ? pickIndex(kural.n, words(`${kural.l1} ${kural.l2}`).length) : -1;

  const go = (next: number) => {
    setCard(next % 10);
    setRevealed(false);
  };

  const poem = kural
    ? [kural.l1, kural.l2].map((line, li) => {
        const offset = li === 0 ? 0 : words(kural.l1).length;
        return (
          <span key={li} className="block">
            {words(line).map((w, wi) => (
              <span key={wi}>
                {wi > 0 ? " " : null}
                {mode === "hideWord" && !revealed && offset + wi === hiddenWord ? (
                  <span className="inline-block min-w-16 border-b-2 border-ink-muted">
                    <span lang={uiLang} className="sr-only">
                      {t("study.hiddenWord")}
                    </span>
                  </span>
                ) : (
                  w
                )}
              </span>
            ))}
          </span>
        );
      })
    : null;

  return (
    <div className="mx-auto grid max-w-3xl gap-6">
      <header>
        <h1 className="font-semibold" style={{ fontSize: "var(--step-3)" }}>
          {t("study.title")}
        </h1>
        <p className="text-ink-muted">{t("study.intro")}</p>
      </header>
      <div className="flex flex-wrap items-end gap-4">
        <ChapterSelect value={chapter} onChange={(c) => (setChapter(c), go(0))} names={chapters} />
        <fieldset className="flex flex-wrap gap-2">
          <legend className="mb-1 font-semibold">{t("study.mode")}</legend>
          {MODES.map((m) => (
            <label
              key={m}
              className={`${BTN} cursor-pointer has-[:checked]:bg-periwinkle focus-within:outline-3 focus-within:outline-offset-2 focus-within:outline-ring`}
            >
              <input
                type="radio"
                name="mode"
                value={m}
                checked={mode === m}
                onChange={() => (setMode(m), setRevealed(false))}
                className="sr-only"
              />
              {t(`study.mode.${m}`)}
            </label>
          ))}
        </fieldset>
      </div>
      <p className="text-ink-muted" aria-live="polite">
        {t("study.progress", { known: known.length, total: 10 })}
      </p>
      {kural ? (
        <KuralLeaf.Root tint={(chapters[chapter - 1]?.paal ?? 1) as 1 | 2 | 3}>
          <p className="mb-2 text-ink-muted tabular-nums">{t("kural.label", { n: kural.n })}</p>
          <div
            lang="ta"
            className="font-poem"
            style={{ fontSize: "var(--step-2)", lineHeight: 1.75 }}
          >
            {mode === "hideTamil" && !revealed ? (
              <span className="block h-24 rounded-lg bg-surface/60">
                <span lang={uiLang} className="sr-only">
                  {t("study.hidden")}
                </span>
              </span>
            ) : (
              poem
            )}
          </div>
          {mode === "hideMeaning" && !revealed ? (
            <p className="mt-4 text-ink">
              <span aria-hidden="true">…</span>
              <span className="sr-only">{t("study.hidden")}</span>
            </p>
          ) : meaning ? (
            <LabelledMeaning meaning={meaning} lang={lang ?? "en"} className="mt-4" />
          ) : null}
          <KuralLeaf.Footer>
            {!revealed ? (
              <button
                type="button"
                onClick={() => setRevealed(true)}
                className={`${BTN} bg-periwinkle font-semibold`}
              >
                {t("study.reveal")}
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => (markKnown(chapter, kural.n, true), go(card + 1))}
                  className={`${BTN} bg-sky font-semibold`}
                >
                  {t("study.gotIt")}
                </button>
                <button
                  type="button"
                  onClick={() => (markKnown(chapter, kural.n, false), go(card + 1))}
                  className={BTN}
                >
                  {t("study.again")}
                </button>
              </>
            )}
            <button type="button" onClick={() => go(card + 1)} className={BTN}>
              {t("study.next")}
            </button>
          </KuralLeaf.Footer>
        </KuralLeaf.Root>
      ) : failed ? (
        <LoadFailed onRetry={retry} />
      ) : (
        <p className="min-h-48 text-ink-muted">{t("data.loading")}</p>
      )}
    </div>
  );
}

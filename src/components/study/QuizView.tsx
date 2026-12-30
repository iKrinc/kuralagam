"use client";

import { useMemo, useState } from "react";
import type { Meaning } from "@/lib/data/schema";
import { words } from "@/lib/data/text";
import { useMeaningLanguages } from "@/lib/data/use-meaning-languages";
import { useT } from "@/lib/i18n/use-t";
import { LabelledMeaning } from "@/components/kural/MeaningText";
import { LoadFailed } from "@/components/ui/LoadFailed";
import { ChapterSelect } from "./ChapterSelect";
import { pickIndex, useChapterData } from "./useChapterData";

type Kind = "missingWord" | "matchMeaning";
type Question = {
  prompt: string | Meaning;
  options: { label: string; lang: string; correct: boolean }[];
};
const BTN =
  "tap inline-flex items-center rounded-full border border-line bg-surface px-4 text-ink hover:bg-sky";

export function QuizView({ chapters }: { chapters: { n: number; ta: string; en: string }[] }) {
  const { t } = useT();
  const [lang] = useMeaningLanguages();
  const [chapter, setChapter] = useState(1);
  const [kind, setKind] = useState<Kind>("missingWord");
  const [round, setRound] = useState(0);
  const [answer, setAnswer] = useState<number | null>(null);
  const [score, setScore] = useState({ score: 0, total: 0 });
  const { data, failed, retry } = useChapterData(chapter, lang ?? "en");

  const question = useMemo<Question | null>(() => {
    if (!data || data.kurals.length < 4) return null;
    const ks = data.kurals;
    const target = ks[pickIndex(round + chapter * 7, ks.length)]!;
    const others = ks.filter((k) => k.n !== target.n);
    const distractors = [0, 1, 2]
      .map((i) => others[pickIndex(round * 3 + i + 11, others.length - i) + 0]!)
      .filter((k, i, a) => a.findIndex((x) => x.n === k.n) === i);
    if (kind === "missingWord") {
      const all = words(`${target.l1} ${target.l2}`);
      const hide = pickIndex(target.n + round, all.length);
      const pool = [...new Set(others.flatMap((k) => words(`${k.l1} ${k.l2}`)))].filter(
        (w) => w !== all[hide],
      );
      const wrong = [0, 1, 2]
        .map((i) => pool[pickIndex(round * 5 + i * 17 + target.n, pool.length)]!)
        .filter((w, i, a) => w && a.indexOf(w) === i);
      const prompt = all.map((w, i) => (i === hide ? "_____" : w)).join(" ");
      const options = [
        { label: all[hide]!, lang: "ta", correct: true },
        ...wrong.map((w) => ({ label: w, lang: "ta", correct: false })),
      ];
      return {
        prompt,
        options: options.sort((a, b) => a.label.localeCompare(b.label, "ta")),
      };
    }
    const meaning = data.meanings.get(target.n);
    if (!meaning) return null;
    const options = [target, ...distractors].map((k) => ({
      label: `${k.l1} ${k.l2}`,
      lang: "ta",
      correct: k.n === target.n,
    }));
    return {
      prompt: meaning,
      options: options.sort((a, b) => a.label.localeCompare(b.label, "ta")),
    };
  }, [data, round, kind, chapter]);

  const choose = (i: number) => {
    if (answer !== null || !question) return;
    setAnswer(i);
    setScore((s) => ({
      score: s.score + (question.options[i]!.correct ? 1 : 0),
      total: s.total + 1,
    }));
  };
  const next = () => {
    setRound((r) => r + 1);
    setAnswer(null);
  };

  return (
    <div className="mx-auto grid max-w-3xl gap-6">
      <h1 className="font-semibold" style={{ fontSize: "var(--step-3)" }}>
        {t("quiz.title")}
      </h1>
      <div className="flex flex-wrap items-end gap-4">
        <ChapterSelect value={chapter} onChange={(c) => (setChapter(c), next())} names={chapters} />
        <fieldset className="flex flex-wrap gap-2">
          <legend className="mb-1 font-semibold">{t("quiz.type")}</legend>
          {(["missingWord", "matchMeaning"] as const).map((k) => (
            <label
              key={k}
              className={`${BTN} cursor-pointer has-[:checked]:bg-periwinkle focus-within:outline-3 focus-within:outline-offset-2 focus-within:outline-ring`}
            >
              <input
                type="radio"
                name="kind"
                checked={kind === k}
                onChange={() => (setKind(k), next())}
                className="sr-only"
              />
              {t(`quiz.${k}`)}
            </label>
          ))}
        </fieldset>
      </div>
      <p aria-live="polite" className="text-ink-muted">
        {t("quiz.score", score)}
      </p>
      {question ? (
        <section className="card grid gap-4 rounded-[var(--radius-card)] border border-line bg-surface p-5">
          <h2 className="font-semibold">{t(`quiz.${kind}`)}</h2>
          {typeof question.prompt === "string" ? (
            <p lang="ta" className="font-poem" style={{ fontSize: "var(--step-1)" }}>
              {question.prompt}
            </p>
          ) : (
            <div>
              <LabelledMeaning
                meaning={question.prompt}
                lang={lang ?? "en"}
                className="text-[length:var(--step-1)]"
              />
            </div>
          )}
          <ul className="grid gap-2">
            {question.options.map((o, i) => {
              const state =
                answer === null
                  ? ""
                  : o.correct
                    ? "bg-sky font-semibold"
                    : i === answer
                      ? "bg-blush line-through"
                      : "opacity-80";
              return (
                <li key={`${round}-${i}`}>
                  <button
                    type="button"
                    lang={o.lang}
                    onClick={() => choose(i)}
                    aria-disabled={answer !== null}
                    className={`tap w-full rounded-2xl border border-line px-4 py-2 text-start text-ink ${state}`}
                  >
                    {o.label}
                  </button>
                </li>
              );
            })}
          </ul>
          {answer !== null ? (
            <div className="flex flex-wrap items-center gap-3">
              <p role="status" className="font-semibold">
                {question.options[answer]!.correct ? t("quiz.correct") : t("quiz.wrong")}
              </p>
              <button type="button" onClick={next} className={`${BTN} bg-periwinkle font-semibold`}>
                {t("quiz.next")}
              </button>
            </div>
          ) : null}
        </section>
      ) : failed || data ? (
        <LoadFailed onRetry={retry} />
      ) : (
        <p className="min-h-48 text-ink-muted">{t("data.loading")}</p>
      )}
    </div>
  );
}

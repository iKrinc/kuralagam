"use client";

import Link from "next/link";
import { useEffect } from "react";
import type { LessonResult } from "@/lib/game/store";
import { useT } from "@/lib/i18n/use-t";
import { muracu, parai, pluck } from "@/lib/sound/engine";
import { Dust } from "./OlaiLeaf";
import { Sprite } from "./Sprite";

/** End of a lesson: ink, lamp, flower, rank-up and newly stamped seals, each with its own sound. */
export function LessonSummary({
  result,
  again,
  stars,
  slips,
  ritual = 0,
}: {
  result: LessonResult;
  again: () => void;
  stars: 1 | 2 | 3;
  slips: number;
  ritual?: number;
}) {
  const { t, lang } = useT();
  useEffect(() => {
    // One rising note per star as each one stamps down, then the drum for bigger news.
    const timers = Array.from({ length: stars }, (_, i) =>
      window.setTimeout(() => pluck(i * 2 + 2, 0.6), 350 + i * 320),
    );
    const drum = window.setTimeout(
      () => (result.rankUp ? muracu() : result.achievements.length ? parai() : undefined),
      350 + stars * 320,
    );
    return () => [...timers, drum].forEach((x) => window.clearTimeout(x));
  }, [result, stars]);

  return (
    <section
      aria-labelledby="summary-title"
      className="rise mx-auto grid max-w-xl justify-items-center gap-5 text-center"
    >
      <h2 id="summary-title" className="font-semibold" style={{ fontSize: "var(--step-3)" }}>
        {t("summary.title")}
      </h2>
      <div className="relative">
        <p className="sr-only">{t("summary.stars", { stars })}</p>
        <ul className="flex items-end gap-2" aria-hidden="true">
          {[0, 1, 2].map((i) => (
            <li
              key={i}
              className={i < stars ? "stamp" : ""}
              style={{ animationDelay: `${350 + i * 320}ms` }}
            >
              <Sprite
                name={i < stars ? "star" : "star-empty"}
                className={i === 1 ? "size-20" : "size-14"}
              />
            </li>
          ))}
        </ul>
        {stars === 3 ? <Dust seed={7} /> : null}
      </div>
      <p className="font-semibold text-ink">
        {slips === 0 ? t("summary.perfect") : t("summary.slips", { n: slips })}
      </p>
      <div className="flex items-center gap-4">
        <span className="relative inline-block size-20">
          <Sprite name="lamp" className="absolute inset-0 size-20" />
          <Sprite name="flame" className="flicker absolute inset-0 size-20" />
        </span>
        <div className="text-start">
          <p className="font-semibold text-ink" style={{ fontSize: "var(--step-2)" }}>
            {t("summary.ink", { ink: result.ink })}
          </p>
          <p className="text-ink-muted">{t("summary.lamp", { days: result.lampStreak })}</p>
        </div>
      </div>

      {ritual > 0 ? (
        <p className="stamp rounded-full bg-sky px-4 py-2 font-semibold text-ink">
          {t("ritual.bonus", { ink: ritual })}
        </p>
      ) : null}

      {result.flower ? (
        <p className="stamp inline-flex items-center gap-2 rounded-full bg-surface px-4 py-2 text-ink">
          <Sprite name={`flower-${result.flower}`} className="size-8" />
          {t("summary.flower", { flower: t(`tinai.${result.flower}`) })}
        </p>
      ) : null}

      {result.rankUp ? (
        <p
          className="stamp rounded-2xl bg-sky px-5 py-3 font-semibold text-ink"
          style={{ fontSize: "var(--step-1)" }}
        >
          {t("summary.rankUp", {
            rank: lang === "ta" ? result.rankUp.ta : `${result.rankUp.en} · ${result.rankUp.ta}`,
          })}
        </p>
      ) : null}

      {result.achievements.length ? (
        <ul className="flex flex-wrap justify-center gap-4">
          {result.achievements.map((a, i) => (
            <li
              key={a.id}
              className="stamp grid justify-items-center gap-1"
              style={{ animationDelay: `${i * 180}ms` }}
            >
              <span className="relative inline-grid size-20 place-items-center">
                <Sprite name="seal" className="absolute inset-0 size-20" />
                <span lang="ta" className="relative px-2 text-xs font-semibold text-surface">
                  {a.ta}
                </span>
              </span>
              <span className="text-ink">
                {t("summary.achievement", { name: lang === "ta" ? a.ta : a.en })}
              </span>
            </li>
          ))}
        </ul>
      ) : null}

      <div className="flex flex-wrap justify-center gap-3">
        <button
          type="button"
          onClick={again}
          className="tap rounded-full bg-kumkum px-6 font-semibold text-surface"
        >
          {t("summary.again")}
        </button>
        <Link
          href="/play"
          className="tap inline-flex items-center rounded-full border border-line bg-surface px-6 text-ink no-underline"
        >
          {t("summary.library")}
        </Link>
      </div>
    </section>
  );
}

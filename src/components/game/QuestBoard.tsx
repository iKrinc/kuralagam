"use client";

import { useState } from "react";
import { questClaimable, questDone, questProgress, questsFor } from "@/lib/game/quests";
import { claimQuest, dailyOf, type GameState } from "@/lib/game/store";
import { useT } from "@/lib/i18n/use-t";
import { chime } from "@/lib/sound/engine";
import { Dust } from "./OlaiLeaf";
import { Sprite } from "./Sprite";

/**
 * Today's three quests, pinned like palm-leaf notes. Each fills as you play; a finished quest is
 * claimed with a tap for bonus ink. The same three quests for everyone on the same day.
 */
export function QuestBoard({ game, today }: { game: GameState; today: number }) {
  const { t } = useT();
  const [burst, setBurst] = useState<string | null>(null);
  if (today === 0) return null; // not hydrated yet: the day is unknown
  const daily = dailyOf(game, today);
  const quests = questsFor(today);

  return (
    <section aria-labelledby="quests" className="grid gap-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="quests" className="font-semibold" style={{ fontSize: "var(--step-2)" }}>
          {t("quest.title")}
        </h2>
        <p className="text-ink-muted" style={{ fontSize: "var(--step--1)" }}>
          {t("quest.reset")}
        </p>
      </div>
      <ul className="grid gap-3 md:grid-cols-3">
        {quests.map((q, i) => {
          const done = questDone(q, daily);
          const claimable = questClaimable(q, daily);
          const progress = questProgress(q, daily);
          return (
            <li
              key={q.id}
              className={`quest olai relative grid gap-2 p-4 ${done ? "quest-done" : ""}`}
              style={{ ["--tilt" as string]: `${(i - 1) * 0.6}deg` }}
            >
              <p className="flex items-start gap-2 font-semibold text-ink">
                <Sprite name={done ? "star" : "star-empty"} className="mt-0.5 size-6 shrink-0" />
                <span>{t(`quest.${q.metric}` as "quest.leaves", { goal: q.goal })}</span>
              </p>
              <div
                role="progressbar"
                aria-label={t(`quest.${q.metric}` as "quest.leaves", { goal: q.goal })}
                aria-valuemin={0}
                aria-valuemax={q.goal}
                aria-valuenow={progress}
                aria-valuetext={t("quest.progress", { done: progress, goal: q.goal })}
                className="h-2.5 overflow-hidden rounded-full bg-bg"
              >
                <div
                  className="h-full rounded-full bg-betel transition-[width] duration-700"
                  style={{ width: `${(progress / q.goal) * 100}%` }}
                />
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="tabular-nums text-ink-muted">
                  {t("quest.progress", { done: progress, goal: q.goal })}
                </span>
                {claimable ? (
                  <button
                    type="button"
                    onClick={() => {
                      if (claimQuest(q) > 0) {
                        chime();
                        setBurst(q.id);
                      }
                    }}
                    className="tap claim-glow rounded-full bg-kumkum px-4 font-semibold text-surface"
                  >
                    {t("quest.claim", { ink: q.reward })}
                  </button>
                ) : done ? (
                  <span className="stamp rounded-full bg-sky px-3 py-1 font-semibold text-ink">
                    {t("quest.claimed")}
                  </span>
                ) : (
                  <span className="text-ink-muted">+{q.reward}</span>
                )}
              </div>
              {burst === q.id ? <Dust seed={i + 2} /> : null}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

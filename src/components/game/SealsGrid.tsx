"use client";

import { ACHIEVEMENTS } from "@/lib/game/achievements";
import type { GameState } from "@/lib/game/store";
import { useT } from "@/lib/i18n/use-t";
import { Sprite } from "./Sprite";

/** Achievements as terracotta seals: fired and stamped when earned, plain clay when not. */
export function SealsGrid({ game }: { game: GameState }) {
  const { t, lang } = useT();
  return (
    <section aria-labelledby="seals">
      <h2 id="seals" className="mb-3 font-semibold" style={{ fontSize: "var(--step-2)" }}>
        {t("game.seals")}
      </h2>
      <ul className="grid grid-cols-1 gap-4 min-[420px]:grid-cols-2 sm:grid-cols-3 lg:grid-cols-4">
        {ACHIEVEMENTS.map((a) => {
          const earned = a.id in game.achievements;
          return (
            <li
              key={a.id}
              className="flex items-center gap-3 rounded-[var(--radius-card)] border border-line bg-surface p-3"
            >
              <span className="relative inline-grid size-14 shrink-0 place-items-center">
                <Sprite
                  name={earned ? "seal" : "seal-locked"}
                  className="absolute inset-0 size-14"
                />
                {earned ? (
                  <Sprite
                    name={
                      a.icon === "flower"
                        ? "flower-mullai"
                        : a.icon === "lamp"
                          ? "flame"
                          : a.icon === "yazh"
                            ? "yazh"
                            : a.icon === "bundle"
                              ? "bundle"
                              : "leaf"
                    }
                    className="relative size-7"
                  />
                ) : null}
              </span>
              <span className="min-w-0 [overflow-wrap:anywhere]">
                <span lang="ta" className="block font-semibold text-ink">
                  {a.ta}
                </span>
                {lang !== "ta" ? <span className="block text-ink">{a.en}</span> : null}
                <span className="block text-ink-muted" style={{ fontSize: "var(--step--1)" }}>
                  {earned ? a.hint : `${t("game.locked")} · ${a.hint}`}
                </span>
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

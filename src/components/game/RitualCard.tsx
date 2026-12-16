"use client";

import Link from "next/link";
import { kuralOfTheDay } from "@/lib/data/kural-of-day";
import { RITUAL_INK, ritualDone, type GameState } from "@/lib/game/store";
import { useT } from "@/lib/i18n/use-t";
import { conch } from "@/lib/sound/engine";
import { Sprite } from "./Sprite";

/** The Kural-of-the-day ritual on the Play page: open the day's leaf, hear it, etch it. */
export function RitualCard({ game, today }: { game: GameState; today: number }) {
  const { t } = useT();
  if (today === 0) return null; // the day is unknown until hydration
  const done = ritualDone(game, today);
  const n = kuralOfTheDay(new Date());
  return (
    <section
      aria-labelledby="ritual"
      className={`olai flex flex-wrap items-center gap-4 p-5 ${done ? "quest-done" : ""}`}
    >
      <span aria-hidden="true" className="relative inline-block size-14 shrink-0">
        <Sprite name="leaf" className="absolute inset-0 size-14" />
        <Sprite name={done ? "star" : "conch"} className="absolute -end-2 -top-2 size-8" />
      </span>
      <div className="grid flex-1 gap-1">
        <h2 id="ritual" className="font-semibold" style={{ fontSize: "var(--step-1)" }}>
          {t("ritual.title")} · {t("kural.label", { n })}
        </h2>
        <p className="text-ink-muted">
          {done ? t("ritual.done") : t("ritual.steps", { ink: RITUAL_INK })}
        </p>
      </div>
      {done ? null : (
        <Link
          href="/play/lesson?daily=1"
          onClick={() => conch()}
          className="tap claim-glow inline-flex items-center rounded-full bg-kumkum px-6 font-semibold text-surface no-underline"
        >
          {t("ritual.start")}
        </Link>
      )}
    </section>
  );
}

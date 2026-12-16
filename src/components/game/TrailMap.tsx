"use client";

import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { chapterRange } from "@/lib/data/constants";
import { inbamTinai } from "@/lib/game/inbam-tinai";
import { bundleStars } from "@/lib/game/quests";
import { TINAI } from "@/lib/game/rules";
import type { GameState } from "@/lib/game/store";
import { useT } from "@/lib/i18n/use-t";
import { rustle } from "@/lib/sound/engine";
import { Sprite } from "./Sprite";

export type HallChapter = { n: number; ta: string; en: string; paal: number };
export type Hall = { n: number; ta: string; chapters: HallChapter[] };

const ROW = 9.5; // rem per row of stones
const CY = 4; // rem from a row's top to the centre of its stones
const WIDE = "(min-width: 640px)";

function subscribe(cb: () => void) {
  const m = window.matchMedia(WIDE);
  m.addEventListener("change", cb);
  return () => m.removeEventListener("change", cb);
}
const useCols = () =>
  useSyncExternalStore(
    subscribe,
    () => (window.matchMedia(WIDE).matches ? 5 : 3),
    () => 5,
  );

function progress(game: GameState, ch: number) {
  const [first, last] = chapterRange(ch);
  let done = 0;
  let gold = 0;
  for (let n = first; n <= last; n++) {
    const tier = game.leaves[n]?.tier ?? 0;
    if (tier >= 2) done++;
    if (tier >= 4) gold++;
  }
  return { done, gold };
}

/**
 * The library as a winding trail: each hall is a path of bundle stones that snakes back and forth.
 * Stones show stars; Kili the parrot perches on the bundle to restore next. DOM order follows the
 * trail, so keyboard focus walks it in the same order the eye does.
 */
export function TrailMap({
  halls,
  game,
  current,
}: {
  halls: Hall[];
  game: GameState;
  current: number;
}) {
  const { t } = useT();
  const cols = useCols();
  const home = halls.find((h) => h.chapters.some((c) => c.n === current))?.n ?? 1;
  const [picked, setPicked] = useState<number | null>(null);
  const shown = picked ?? home;
  const hall = halls.find((h) => h.n === shown) ?? halls[0]!;
  const rows = Math.ceil(hall.chapters.length / cols);
  const pct = (x: number) => `${(x / cols) * 100}%`;

  return (
    <section aria-labelledby="trail" className="grid gap-4">
      <h2 id="trail" className="font-semibold" style={{ fontSize: "var(--step-2)" }}>
        {t("trail.title")}
      </h2>
      <div className="flex flex-wrap gap-2">
        {halls.map((h) => (
          <button
            key={h.n}
            type="button"
            aria-pressed={h.n === shown}
            onClick={() => {
              rustle();
              setPicked(h.n);
            }}
            className={`tap rounded-full border border-line px-4 text-ink hall-${h.n} aria-pressed:font-semibold aria-pressed:shadow-[0_0_0_2px_var(--laterite)]`}
          >
            <span lang="ta">{h.ta}</span> · {t(`paal.${h.n}` as "paal.1")}
          </button>
        ))}
      </div>

      {hall.n === 3 ? (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-ink-muted">
          <span>{t("trail.moods")}</span>
          <ul className="flex flex-wrap gap-3">
            {TINAI.map((ti) => (
              <li key={ti.id} className="inline-flex items-center gap-1 text-ink">
                <Sprite name={`flower-${ti.id}`} className="size-6" />
                {t(`tinai.${ti.id}` as "tinai.kurinji")}
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <div
        className={`trail-ground hall-${hall.n} relative overflow-hidden rounded-[var(--radius-card)] border border-line px-1`}
        style={{ height: `${rows * ROW + 2.5}rem` }}
      >
        <div aria-hidden="true" className="absolute inset-x-1 top-8 bottom-0">
          {Array.from({ length: rows }, (_, r) => {
            const m = Math.min(cols, hall.chapters.length - r * cols);
            const odd = r % 2 === 1;
            const top = `${r * ROW + CY}rem`;
            return (
              <span key={r}>
                {m > 1 ? (
                  <span
                    className="trail-rope absolute"
                    style={{ top, left: pct(odd ? cols - m + 0.5 : 0.5), width: pct(m - 1) }}
                  />
                ) : null}
                {r < rows - 1 ? (
                  <span
                    className={`trail-turn absolute ${odd ? "trail-turn-start" : "trail-turn-end"}`}
                    style={{
                      top,
                      height: `${ROW}rem`,
                      width: pct(0.5),
                      left: odd ? 0 : pct(cols - 0.5),
                    }}
                  />
                ) : null}
              </span>
            );
          })}
        </div>

        <ol
          className="relative grid pt-8"
          style={{
            gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
            gridAutoRows: `${ROW}rem`,
          }}
        >
          {hall.chapters.map((c, i) => {
            const r = Math.floor(i / cols);
            const j = i % cols;
            const p = progress(game, c.n);
            const stars = bundleStars(p.done, p.gold);
            const here = c.n === current;
            const mood = inbamTinai(c.n);
            const state = p.done === 10 ? "done" : p.done > 0 ? "begun" : "new";
            return (
              <li
                key={c.n}
                className="grid justify-items-center"
                style={{ gridRow: r + 1, gridColumn: r % 2 === 1 ? cols - j : j + 1 }}
              >
                <Link
                  href={`/play/lesson?bundle=${c.n}`}
                  className="trail-node group grid w-full justify-items-center gap-1 px-1 text-ink no-underline"
                >
                  <span className="relative mt-4 block">
                    {here ? (
                      <span
                        aria-hidden="true"
                        className="kili-perch absolute -top-11 start-1/2 -ms-5"
                      >
                        <Sprite name="kili" className="size-10" />
                      </span>
                    ) : null}
                    <span
                      className={`stone stone-${state} grid size-16 place-items-center rounded-full font-semibold tabular-nums ${here ? "stone-here" : ""}`}
                      style={{ fontSize: "var(--step-1)" }}
                    >
                      {c.n}
                    </span>
                    {mood ? (
                      <span aria-hidden="true" className="absolute -bottom-1 -end-2">
                        <Sprite name={`flower-${mood}`} className="size-6" />
                      </span>
                    ) : null}
                  </span>
                  <span className="flex gap-0.5" aria-hidden="true">
                    {[0, 1, 2].map((s) => (
                      <Sprite key={s} name={s < stars ? "star" : "star-empty"} className="size-4" />
                    ))}
                  </span>
                  <span lang="ta" className="block max-w-full truncate text-xs font-semibold">
                    {c.ta}
                  </span>
                  <span className="sr-only">
                    {`, ${c.en}. ${t("game.bundleProgress", { done: p.done })}. ${t("trail.stars", { stars })}.${mood ? ` ${t(`tinai.${mood}` as "tinai.kurinji")}.` : ""}${here ? ` ${t("trail.here")}.` : ""}`}
                  </span>
                </Link>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}

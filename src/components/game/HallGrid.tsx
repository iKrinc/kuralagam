"use client";

import Link from "next/link";
import { chapterRange } from "@/lib/data/constants";
import type { GameState } from "@/lib/game/store";
import { useT } from "@/lib/i18n/use-t";
import { Sprite } from "./Sprite";

export type HallChapter = { n: number; ta: string; en: string; paal: number };
export type Hall = { n: number; ta: string; chapters: HallChapter[] };

const HALL_TINT = { 1: "bg-sky/70", 2: "bg-periwinkle/80", 3: "bg-blush/80" } as const;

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

/** The three halls (அறம், பொருள், இன்பம்) with every bundle and how much of it is restored. */
export function HallGrid({ halls, game }: { halls: Hall[]; game: GameState }) {
  const { t } = useT();
  return (
    <section aria-labelledby="halls" className="grid gap-8">
      <h2 id="halls" className="font-semibold" style={{ fontSize: "var(--step-2)" }}>
        {t("game.halls")}
      </h2>
      {halls.map((hall) => (
        <section key={hall.n} aria-labelledby={`hall-${hall.n}`}>
          <h3
            id={`hall-${hall.n}`}
            className="mb-3 flex items-baseline gap-3 font-semibold"
            style={{ fontSize: "var(--step-1)" }}
          >
            <span lang="ta">{hall.ta}</span>
            <span className="font-normal text-ink-muted">{t(`paal.${hall.n}` as "paal.1")}</span>
          </h3>
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {hall.chapters.map((c) => {
              const p = progress(game, c.n);
              const restored = p.done === 10;
              return (
                <li key={c.n}>
                  <Link
                    href={`/play/lesson?bundle=${c.n}`}
                    className={`card flex h-full flex-col gap-2 rounded-[var(--radius-card)] border p-3 text-ink no-underline transition hover:-translate-y-0.5 ${HALL_TINT[c.paal as 1 | 2 | 3]} ${restored ? "border-turmeric shadow-[0_0_0_2px_var(--turmeric)]" : "border-line"}`}
                  >
                    <Sprite
                      name="bundle"
                      className={`h-8 w-full ${p.done === 0 ? "opacity-60 grayscale" : ""}`}
                    />
                    <span className="flex items-baseline justify-between gap-2">
                      <span lang="ta" className="truncate font-semibold">
                        {c.ta}
                      </span>
                      <span className="tabular-nums text-ink-muted">{c.n}</span>
                    </span>
                    {/* Visible text names the link (WCAG 2.5.3); these details are for screen readers. */}
                    <span className="sr-only">
                      {`, ${c.en}. ${t("game.bundleProgress", { done: p.done })}`}
                    </span>
                    <span className="flex gap-0.5" aria-hidden="true">
                      {Array.from({ length: 10 }, (_, i) => (
                        <span
                          key={i}
                          className={`h-1.5 flex-1 rounded-full ${i < p.gold ? "bg-turmeric" : i < p.done ? "bg-laterite" : "bg-surface"}`}
                        />
                      ))}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </section>
  );
}

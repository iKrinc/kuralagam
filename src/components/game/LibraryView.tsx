"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { CHAPTER_COUNT, chapterRange } from "@/lib/data/constants";
import { epochDay, isDue, lampLit, type LeafState } from "@/lib/game/rules";
import { useGame } from "@/lib/game/store";
import { useT } from "@/lib/i18n/use-t";
import { conch } from "@/lib/sound/engine";
import { Landscape } from "../scene/Landscape";
import { LibraryFile } from "./LibraryFile";
import { LibraryStats } from "./LibraryStats";
import { QuestBoard } from "./QuestBoard";
import { RitualCard } from "./RitualCard";
import { SealsGrid } from "./SealsGrid";
import { SoundToggle } from "./SoundToggle";
import { Sprite } from "./Sprite";
import { TrailMap, type Hall } from "./TrailMap";

const noop = () => () => undefined;

/** First bundle that still has unrestored leaves; the "Continue" target. */
function nextBundle(leaves: Record<string, LeafState | undefined>): number {
  for (let ch = 1; ch <= CHAPTER_COUNT; ch++) {
    const [first, last] = chapterRange(ch);
    for (let n = first; n <= last; n++) if ((leaves[n]?.tier ?? 0) < 2) return ch;
  }
  return 1;
}

export function LibraryView({ halls }: { halls: Hall[] }) {
  const { t } = useT();
  const game = useGame();
  const today = useSyncExternalStore(
    noop,
    () => epochDay(new Date()),
    () => 0,
  );
  const leaves = game.leaves as Record<string, LeafState>;
  const due = Object.values(leaves).filter((l) => isDue(l, today)).length;
  const started = Object.keys(leaves).length > 0;
  const bundle = nextBundle(leaves);
  // The conch opens the day's first lesson (always on a tap, so audio is allowed).
  const onStart = () => !lampLit(game.lamp, today) && conch();

  return (
    <div className="grid gap-8">
      <Landscape>
        <header className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-2xl">
            <h1
              className="flex items-center gap-3 font-semibold"
              style={{ fontSize: "var(--step-3)" }}
            >
              <Sprite name="stylus" className="size-10" />
              <span>{t("game.title")}</span>
            </h1>
            <p className="mt-2 text-ink-muted">{t("game.story")}</p>
          </div>
          <SoundToggle />
        </header>
      </Landscape>

      <LibraryStats game={game} />

      <div className="flex flex-wrap gap-3">
        <Link
          href={`/play/lesson?bundle=${bundle}`}
          onClick={onStart}
          className="tap inline-flex items-center gap-2 rounded-full bg-kumkum px-6 font-semibold text-surface no-underline"
        >
          {started ? t("game.continue") : t("game.start")} · {t("game.bundle", { n: bundle })}
        </Link>
        {due > 0 ? (
          <Link
            href="/play/lesson?review=1"
            onClick={onStart}
            className="tap inline-flex items-center gap-2 rounded-full border border-line bg-surface px-6 font-semibold text-ink no-underline"
          >
            <Sprite name="lamp" className="size-6" />
            {t("game.review", { count: due })}
          </Link>
        ) : null}
      </div>

      <RitualCard game={game} today={today} />
      <QuestBoard game={game} today={today} />
      <TrailMap halls={halls} game={game} current={bundle} />
      <SealsGrid game={game} />
      <LibraryFile />
    </div>
  );
}

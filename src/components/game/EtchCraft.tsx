"use client";

import { useMemo, useState } from "react";
import type { Kural } from "@/lib/data/schema";
import { words } from "@/lib/data/text";
import { shuffle } from "@/lib/game/shuffle";
import { useT } from "@/lib/i18n/use-t";
import { chime, pluck, scratch, thud } from "@/lib/sound/engine";
import { Dust, OlaiLeaf } from "./OlaiLeaf";

export type CraftResult = { mistakes: number };
/** Shared by every craft: report each tap to the lesson HUD, and take hints bought with ink. */
export type CraftProps = {
  kural: Kural;
  onDone: (r: CraftResult) => void;
  onTap?: (correct: boolean) => void;
  /** Bumped by the lesson each time a hint is bought; the craft lights the next answer. */
  hint?: number;
};

/** Which position a bought hint applies to: the position current when `hint` last changed. */
export function useHintPos(hint: number, pos: number): number {
  const [seen, setSeen] = useState(hint);
  const [at, setAt] = useState(-1);
  if (seen !== hint) {
    setSeen(hint);
    setAt(pos);
  }
  return at;
}

/**
 * Etch (எழுது): tap the words in order; each is incised (pale groove) and, when the couplet is
 * complete, soot is rubbed in and the letters bloom into ink. Duplicate words are interchangeable.
 */
export function EtchCraft({ kural, onDone, onTap, hint = 0 }: CraftProps) {
  const { t } = useT();
  const lines = useMemo(() => [words(kural.l1), words(kural.l2)], [kural]);
  const sequence = useMemo(() => lines.flat(), [lines]);
  const tiles = useMemo(
    () =>
      shuffle(
        sequence.map((w, id) => ({ id, w })),
        kural.n * 7919,
      ),
    [sequence, kural.n],
  );
  const [used, setUsed] = useState<number[]>([]);
  const [mistakes, setMistakes] = useState(0);
  const [missesHere, setMissesHere] = useState(0);
  const [shaking, setShaking] = useState<number | null>(null);
  const [message, setMessage] = useState("");
  const pos = used.length;
  const complete = pos === sequence.length;
  const hintPos = useHintPos(hint, pos);

  const tap = (tile: { id: number; w: string }) => {
    if (complete || used.includes(tile.id)) return;
    onTap?.(tile.w === sequence[pos]);
    if (tile.w === sequence[pos]) {
      scratch();
      pluck(pos);
      const next = [...used, tile.id];
      setUsed(next);
      setMissesHere(0);
      setMessage(t("craft.word", { word: tile.w }));
      if (next.length === sequence.length) {
        window.setTimeout(chime, 250);
        setMessage(t("craft.done"));
      }
    } else {
      thud();
      setMistakes((m) => m + 1);
      setMissesHere((m) => m + 1);
      setShaking(tile.id);
      setMessage(t("craft.wrong"));
      window.setTimeout(() => setShaking(null), 400);
    }
  };

  const hintId =
    missesHere >= 2 || hintPos === pos
      ? tiles.find((x) => !used.includes(x.id) && x.w === sequence[pos])?.id
      : undefined;
  let k = 0;

  return (
    <div className="grid gap-5">
      <div className="relative">
        <OlaiLeaf label={t("craft.etch")}>
          {lines.map((line, li) => (
            <span key={li} className="block">
              {line.map((w, wi) => {
                const index = k++;
                const carved = index < pos;
                return (
                  <span key={wi}>
                    {wi > 0 ? " " : null}
                    {carved ? (
                      <span className={complete ? "inked" : "carved"}>{w}</span>
                    ) : (
                      <span className="word-slot" aria-hidden="true">
                        {w}
                      </span>
                    )}
                  </span>
                );
              })}
            </span>
          ))}
        </OlaiLeaf>
        {complete ? <Dust seed={kural.n} /> : null}
      </div>

      <p role="status" className="min-h-6 text-center text-ink-muted">
        {message}
      </p>

      {complete ? (
        <button
          type="button"
          onClick={() => onDone({ mistakes })}
          className="tap rise mx-auto rounded-full bg-kumkum px-8 font-semibold text-surface"
        >
          {t("craft.next")}
        </button>
      ) : (
        <ul className="flex flex-wrap justify-center gap-3" aria-label={t("craft.etchHelp")}>
          {tiles.map((tile) => (
            <li key={tile.id}>
              <button
                type="button"
                lang="ta"
                data-used={used.includes(tile.id)}
                data-hint={tile.id === hintId}
                aria-hidden={used.includes(tile.id) || undefined}
                tabIndex={used.includes(tile.id) ? -1 : 0}
                onClick={() => tap(tile)}
                className={`tile tap px-4 py-2 font-poem text-ink ${shaking === tile.id ? "shake" : ""}`}
                style={{ fontSize: "var(--step-2)" }}
              >
                {tile.w}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

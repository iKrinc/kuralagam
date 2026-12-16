"use client";

import { useMemo, useState } from "react";
import { words } from "@/lib/data/text";
import { firstLetter } from "@/lib/game/letters";
import { useT } from "@/lib/i18n/use-t";
import { chime, pluck } from "@/lib/sound/engine";
import type { CraftProps } from "./EtchCraft";
import { Dust, OlaiLeaf } from "./OlaiLeaf";
import { Sprite } from "./Sprite";

/** A self-report of "still learning" counts like a lesson with too many slips: the leaf returns soon. */
const NOT_YET = 4;

/**
 * First letters (முதலெழுத்து): only each word's first letter is left on the leaf. Recite the
 * couplet from memory, then reveal the words one by one to check; the lamp brightens with each.
 * The learner says honestly whether they knew it: recall without crutches, nothing to guess.
 */
export function FirstLettersCraft({ kural, onDone }: CraftProps) {
  const { t } = useT();
  const lines = useMemo(() => [words(kural.l1), words(kural.l2)], [kural]);
  const total = lines.flat().length;
  const [shown, setShown] = useState<Set<number>>(() => new Set());
  const all = shown.size === total;
  const glow = 0.3 + 0.7 * (shown.size / total);

  const reveal = (i: number) => {
    if (shown.has(i)) return;
    // Functional update: quick successive taps must each count.
    setShown((prev) => new Set(prev).add(i));
    pluck(shown.size + 1);
    if (shown.size + 1 === total) window.setTimeout(chime, 200);
  };

  let k = 0;
  return (
    <div className="grid gap-5">
      <span aria-hidden="true" className="relative mx-auto inline-block size-16">
        <Sprite name="lamp" className="absolute inset-0 size-16" />
        <span
          className="absolute inset-0 transition-[opacity,transform] duration-500"
          style={{ opacity: glow, transform: `scale(${0.7 + glow * 0.4})` }}
        >
          <Sprite name="flame" className="flicker size-16" />
        </span>
      </span>
      <div className="relative">
        <OlaiLeaf label={t("craft.first")}>
          {lines.map((line, li) => (
            <span key={li} className="block">
              {line.map((w, wi) => {
                const index = k++;
                const open = shown.has(index);
                return (
                  <span key={wi}>
                    {wi > 0 ? " " : null}
                    {open ? (
                      <span className="inked">{w}</span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => reveal(index)}
                        className="first-letter tap rounded-lg px-1 align-baseline text-ink"
                      >
                        {firstLetter(w)}
                        <span aria-hidden="true">…</span>
                        <span className="sr-only">{t("craft.reveal", { n: index + 1 })}</span>
                      </button>
                    )}
                  </span>
                );
              })}
            </span>
          ))}
        </OlaiLeaf>
        {all ? <Dust seed={kural.n + 11} /> : null}
      </div>
      <p className="text-center text-ink-muted">
        {all ? t("craft.firstAsk") : t("craft.firstHelp")}
      </p>
      {all ? (
        <div className="rise flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={() => onDone({ mistakes: 0 })}
            className="tap rounded-full bg-kumkum px-6 font-semibold text-surface"
          >
            {t("craft.firstKnew")}
          </button>
          <button
            type="button"
            onClick={() => onDone({ mistakes: NOT_YET })}
            className="tap rounded-full border border-line bg-surface px-6 text-ink"
          >
            {t("craft.firstLearning")}
          </button>
        </div>
      ) : null}
    </div>
  );
}

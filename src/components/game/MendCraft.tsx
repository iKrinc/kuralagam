"use client";

import { useMemo, useState } from "react";
import type { Kural } from "@/lib/data/schema";
import { words } from "@/lib/data/text";
import { pickHoles, rng, shuffle } from "@/lib/game/shuffle";
import { useT } from "@/lib/i18n/use-t";
import { chime, pluck, thud } from "@/lib/sound/engine";
import { Dust, OlaiLeaf } from "./OlaiLeaf";
import { useHintPos, type CraftProps } from "./EtchCraft";
import { Sprite } from "./Sprite";

/**
 * Mend (சீர்செய்): insects ate the hardest words. Choose the right fragment for each hole, in
 * order. Distractors are real words from other leaves of the same bundle.
 */
export function MendCraft({
  kural,
  bundle,
  onDone,
  onTap,
  hint = 0,
}: CraftProps & { bundle: Kural[] }) {
  const { t } = useT();
  const lines = useMemo(() => [words(kural.l1), words(kural.l2)], [kural]);
  const flat = useMemo(() => lines.flat(), [lines]);
  const holes = useMemo(() => pickHoles(flat, flat.length >= 8 ? 3 : 2, kural.n), [flat, kural.n]);
  const fragments = useMemo(() => {
    const answers = holes.map((i) => flat[i]!);
    const pool = [
      ...new Set(
        bundle.filter((k) => k.n !== kural.n).flatMap((k) => [...words(k.l1), ...words(k.l2)]),
      ),
    ].filter((w) => !flat.includes(w));
    const r = rng(kural.n * 31);
    const distractors: string[] = [];
    while (distractors.length < 3 && pool.length)
      distractors.push(pool.splice(Math.floor(r() * pool.length), 1)[0]!);
    return shuffle(
      [...answers, ...distractors].map((w, id) => ({ id, w })),
      kural.n * 13,
    );
  }, [holes, flat, bundle, kural.n]);

  const [filled, setFilled] = useState<number[]>([]);
  const [mistakes, setMistakes] = useState(0);
  const [shaking, setShaking] = useState<number | null>(null);
  const [message, setMessage] = useState("");
  const current = holes[filled.length];
  const complete = filled.length === holes.length;
  const hintPos = useHintPos(hint, filled.length);

  const tap = (f: { id: number; w: string }) => {
    if (complete || filled.includes(f.id) || current === undefined) return;
    onTap?.(f.w === flat[current]);
    if (f.w === flat[current]) {
      pluck(filled.length * 2);
      const next = [...filled, f.id];
      setFilled(next);
      setMessage(t("craft.word", { word: f.w }));
      if (next.length === holes.length) {
        window.setTimeout(chime, 200);
        setMessage(t("craft.done"));
      }
    } else {
      thud();
      setMistakes((m) => m + 1);
      setShaking(f.id);
      setMessage(t("craft.wrong"));
      window.setTimeout(() => setShaking(null), 400);
    }
  };

  let k = 0;
  return (
    <div className="grid gap-5">
      <div className="relative">
        <OlaiLeaf label={t("craft.mend")}>
          {lines.map((line, li) => (
            <span key={li} className="block">
              {line.map((w, wi) => {
                const index = k++;
                const holeNo = holes.indexOf(index);
                const isHole = holeNo >= 0;
                const repaired = isHole && holeNo < filled.length;
                return (
                  <span key={wi}>
                    {wi > 0 ? " " : null}
                    {!isHole || repaired ? (
                      <span className={repaired ? "inked" : undefined}>{w}</span>
                    ) : (
                      <span
                        className={`relative inline-flex min-w-[3.5em] items-center justify-center rounded-full bg-bg/80 align-middle ${index === current ? "ring-2 ring-turmeric" : ""}`}
                        style={{ height: "1.1em" }}
                      >
                        <span className="sr-only">{t("craft.hole", { n: holeNo + 1 })}</span>
                        {index === current ? (
                          <Sprite name="insect" className="h-[0.55em] w-[1.1em] opacity-80" />
                        ) : null}
                      </span>
                    )}
                  </span>
                );
              })}
            </span>
          ))}
        </OlaiLeaf>
        {complete ? <Dust seed={kural.n + 3} /> : null}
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
        <ul className="flex flex-wrap justify-center gap-3" aria-label={t("craft.mendHelp")}>
          {fragments.map((f) => (
            <li key={f.id}>
              <button
                type="button"
                lang="ta"
                data-used={filled.includes(f.id)}
                data-hint={
                  hintPos === filled.length && current !== undefined && f.w === flat[current]
                }
                tabIndex={filled.includes(f.id) ? -1 : 0}
                onClick={() => tap(f)}
                className={`tile tap px-4 py-2 font-poem text-ink ${shaking === f.id ? "shake" : ""}`}
                style={{ fontSize: "var(--step-2)" }}
              >
                {f.w}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

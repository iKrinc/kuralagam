"use client";

import { useMemo, useState } from "react";
import { words } from "@/lib/data/text";
import { rng, shuffle } from "@/lib/game/shuffle";
import { recordCaught } from "@/lib/game/store";
import { useT } from "@/lib/i18n/use-t";
import { chime, pluck, rustle, thud } from "@/lib/sound/engine";
import { useHintPos, type CraftProps } from "./EtchCraft";
import { Dust, OlaiLeaf } from "./OlaiLeaf";

/** How many leaves drift at once; the next word needed is always among them. */
const AIRBORNE = 4;

/**
 * Catch (பிடி): the wind has scattered the words; they drift down like leaves and the player
 * catches them in order. A missed leaf simply drifts round again, so nothing is lost. Moving
 * content can be paused (WCAG 2.2.2); under reduced motion the leaves rest in place.
 */
export function CatchCraft({ kural, onDone, onTap, hint = 0 }: CraftProps) {
  const { t } = useT();
  const lines = useMemo(() => [words(kural.l1), words(kural.l2)], [kural]);
  const sequence = useMemo(() => lines.flat(), [lines]);
  const order = useMemo(
    () =>
      shuffle(
        sequence.map((w, id) => ({ id, w })),
        kural.n * 4241,
      ),
    [sequence, kural.n],
  );
  // Stable lane, speed and sway for each leaf, so React re-renders never restart its fall.
  const flight = useMemo(() => {
    const r = rng(kural.n * 97);
    return order.map((_, i) => ({
      lane: 6 + ((i * 37 + Math.floor(r() * 20)) % 74),
      secs: 7 + r() * 4,
      delay: -r() * 6,
      sway: r() > 0.5 ? 1 : -1,
    }));
  }, [order, kural.n]);

  const [caught, setCaught] = useState<number[]>([]);
  const [mistakes, setMistakes] = useState(0);
  const [shaking, setShaking] = useState<number | null>(null);
  const [paused, setPaused] = useState(false);
  const [message, setMessage] = useState("");
  const pos = caught.length;
  const complete = pos === sequence.length;
  const hintPos = useHintPos(hint, pos);

  const remaining = order.filter((x) => !caught.includes(x.id));
  const needed = remaining.find((x) => x.w === sequence[pos]);
  const airborne = remaining.slice(0, AIRBORNE);
  if (needed && !airborne.some((x) => x.w === needed.w)) airborne[AIRBORNE - 1] = needed;

  const tap = (leaf: { id: number; w: string }) => {
    if (complete) return;
    const ok = leaf.w === sequence[pos];
    onTap?.(ok);
    if (ok) {
      rustle();
      pluck(pos);
      const next = [...caught, leaf.id];
      setCaught(next);
      recordCaught(1);
      setMessage(t("craft.word", { word: leaf.w }));
      if (next.length === sequence.length) {
        window.setTimeout(chime, 250);
        setMessage(t("craft.done"));
      }
    } else {
      thud();
      setMistakes((m) => m + 1);
      setShaking(leaf.id);
      setMessage(t("craft.wrong"));
      window.setTimeout(() => setShaking(null), 400);
    }
  };

  let k = 0;
  return (
    <div className="grid gap-4">
      <div className="relative">
        <OlaiLeaf label={t("craft.catch")}>
          {lines.map((line, li) => (
            <span key={li} className="block">
              {line.map((w, wi) => {
                const index = k++;
                return (
                  <span key={wi}>
                    {wi > 0 ? " " : null}
                    {index < pos ? (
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
        {complete ? <Dust seed={kural.n + 5} /> : null}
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
        <>
          <ul
            aria-label={t("craft.catchHelp")}
            className="wind-field relative h-80 overflow-hidden rounded-[var(--radius-card)] border border-line"
            data-paused={paused}
          >
            {airborne.map((leaf, slot) => {
              const f = flight[order.indexOf(leaf)]!;
              return (
                <li
                  key={leaf.id}
                  className="falling absolute top-0"
                  style={{
                    insetInlineStart: `${f.lane}%`,
                    animationDuration: `${f.secs}s`,
                    animationDelay: `${f.delay}s`,
                    ["--sway" as string]: `${f.sway * 18}px`,
                    ["--rest" as string]: `${1 + slot * 4.5}rem`,
                  }}
                >
                  <button
                    type="button"
                    lang="ta"
                    data-hint={hintPos === pos && leaf === needed}
                    onClick={() => tap(leaf)}
                    className={`tile tap leaf-tile px-3 py-1.5 font-poem text-ink ${shaking === leaf.id ? "shake" : ""}`}
                    style={{ fontSize: "var(--step-1)" }}
                  >
                    {leaf.w}
                  </button>
                </li>
              );
            })}
          </ul>
          <button
            type="button"
            aria-pressed={paused}
            onClick={() => setPaused((p) => !p)}
            className="tap mx-auto rounded-full border border-line bg-surface px-5 text-ink"
          >
            {paused ? t("craft.resume") : t("craft.pause")}
          </button>
        </>
      )}
    </div>
  );
}

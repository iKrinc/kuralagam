"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { audio } from "@/lib/audio/controller";
import { clipUrl } from "@/lib/audio/recitation";
import { words } from "@/lib/data/text";
import { shuffle } from "@/lib/game/shuffle";
import { useT } from "@/lib/i18n/use-t";
import { chime, pluck, thud } from "@/lib/sound/engine";
import { useHintPos, type CraftProps } from "./EtchCraft";
import { Dust, OlaiLeaf } from "./OlaiLeaf";

/** Where Echo's sound comes from: the device's Tamil voice (word by word) or a verified clip. */
export type EchoVoice = "tts" | "clip";

/**
 * Echo (ஒலி): listen, then tap the words you hear, in order. With a Tamil voice each word is
 * spoken on its own and the next follows each correct tap; with a human clip the whole couplet
 * plays and can be replayed. Only offered when one of those can sound (CLAUDE.md §3.3); if the
 * voice fails mid-way the craft shows the word in writing instead, so it can still be finished.
 */
export function EchoCraft({
  kural,
  onDone,
  onTap,
  hint = 0,
  voice,
}: CraftProps & { voice: EchoVoice }) {
  const { t } = useT();
  const lines = useMemo(() => [words(kural.l1), words(kural.l2)], [kural]);
  const sequence = useMemo(() => lines.flat(), [lines]);
  const tiles = useMemo(
    () =>
      shuffle(
        sequence.map((w, id) => ({ id, w })),
        kural.n * 6007,
      ),
    [sequence, kural.n],
  );
  const [used, setUsed] = useState<number[]>([]);
  const [mistakes, setMistakes] = useState(0);
  const [shaking, setShaking] = useState<number | null>(null);
  const [started, setStarted] = useState(false);
  const [mute, setMute] = useState(false);
  const clip = useRef<HTMLAudioElement | null>(null);
  const pos = used.length;
  const complete = pos === sequence.length;
  const hintPos = useHintPos(hint, pos);

  // If the voice turns out not to work, fall back to writing the word down.
  useEffect(() => audio.onNotice((n) => n.kind === "unavailable" && setMute(true)), []);
  useEffect(
    () => () => {
      clip.current?.pause();
      audio.stop();
    },
    [],
  );

  const say = (i: number) => {
    const w = sequence[i];
    if (!w) return;
    audio.play({ id: `echo-${kural.n}-${i}`, label: w, items: [{ text: w, lang: "ta" }] });
  };
  const listen = () => {
    setStarted(true);
    if (voice === "tts") return say(pos);
    if (!clip.current) {
      const a = new Audio(clipUrl(kural.n));
      a.onerror = () => setMute(true);
      clip.current = a;
    }
    audio.stop();
    clip.current.currentTime = 0;
    void clip.current.play().catch(() => setMute(true));
  };

  const tap = (tile: { id: number; w: string }) => {
    if (complete || used.includes(tile.id)) return;
    const ok = tile.w === sequence[pos];
    onTap?.(ok);
    if (!ok) {
      thud();
      setMistakes((m) => m + 1);
      setShaking(tile.id);
      window.setTimeout(() => setShaking(null), 400);
      return;
    }
    pluck(pos + 2, 0.55); // the yazh answers each word heard right
    setUsed([...used, tile.id]);
    if (pos + 1 === sequence.length) window.setTimeout(chime, 250);
    // Speak the next word inside this tap, so browsers that need a gesture allow it.
    else if (voice === "tts" && !mute) say(pos + 1);
  };

  let k = 0;
  return (
    <div className="grid gap-5">
      <div className="relative">
        <OlaiLeaf label={t("craft.echo")}>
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
        {complete ? <Dust seed={kural.n + 9} /> : null}
      </div>

      <p role="status" className="min-h-6 text-center text-ink-muted">
        {complete
          ? t("craft.done")
          : mute && started
            ? t("craft.echoWritten", { word: sequence[pos] ?? "" })
            : pos > 0
              ? t("craft.word", { word: sequence[pos - 1] ?? "" })
              : ""}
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
          <button
            type="button"
            onClick={listen}
            className="tap mx-auto inline-flex items-center gap-2 rounded-full bg-indigo px-6 font-semibold text-surface"
          >
            <Icon name="play" />
            {!started
              ? t("craft.echoStart")
              : voice === "tts"
                ? t("craft.echoAgain")
                : t("craft.echoReplay")}
          </button>
          <ul className="flex flex-wrap justify-center gap-3" aria-label={t("craft.echoHelp")}>
            {tiles.map((tile) => (
              <li key={tile.id}>
                <button
                  type="button"
                  lang="ta"
                  data-used={used.includes(tile.id)}
                  data-hint={hintPos === pos && tile.w === sequence[pos] && !used.includes(tile.id)}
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
        </>
      )}
    </div>
  );
}

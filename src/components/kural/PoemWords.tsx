"use client";

import { audio } from "@/lib/audio/controller";
import { useAudioState, useAudioSupport } from "@/lib/audio/hooks";
import { jobs } from "@/lib/audio/jobs";
import type { Kural } from "@/lib/data/schema";
import { words } from "@/lib/data/text";
import { useT } from "@/lib/i18n/use-t";
import { usePrefs } from "@/lib/storage/prefs";

/**
 * Both lines of the couplet. With a Tamil voice, every word is a focusable button that speaks just
 * that word, and the word (or line) being spoken is highlighted; otherwise the words are plain text.
 */
export function PoemWords({ kural }: { kural: Kural }) {
  const support = useAudioSupport("ta");
  const state = useAudioState();
  const { rate } = usePrefs();
  const { t } = useT();
  const mine =
    state.jobId?.endsWith(`-${kural.n}`) && state.status !== "idle" ? state.highlight : null;
  const speak = support === "available";

  return (
    <>
      {[kural.l1, kural.l2].map((line, li) => (
        <span
          key={li}
          className={`block rounded-lg ps-[1.1em] -indent-[1.1em] transition-colors ${mine?.line === li && mine.word === null ? "bg-lavender/50" : ""}`}
        >
          {words(line).map((w, wi) => {
            const lit = mine?.line === li && mine.word === wi;
            return (
              <span key={wi}>
                {wi > 0 ? " " : null}
                {speak ? (
                  <button
                    type="button"
                    lang="ta"
                    aria-label={t("audio.word", { word: w })}
                    onClick={() => {
                      audio.setRate(rate);
                      audio.play(jobs.word(kural, w, li, wi));
                    }}
                    className={`poem-word -mx-0.5 min-h-11 rounded-md px-0.5 underline decoration-leaf-edge decoration-dotted underline-offset-[0.35em] hover:bg-sky/70 ${lit ? "bg-lavender" : ""}`}
                  >
                    {w}
                  </button>
                ) : (
                  w
                )}
              </span>
            );
          })}
        </span>
      ))}
    </>
  );
}

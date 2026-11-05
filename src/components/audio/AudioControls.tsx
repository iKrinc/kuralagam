"use client";

import { audio } from "@/lib/audio/controller";
import { useAudioState, useAudioSupport } from "@/lib/audio/hooks";
import { jobs } from "@/lib/audio/jobs";
import type { Kural } from "@/lib/data/schema";
import { useT } from "@/lib/i18n/use-t";
import { RATES, updatePrefs, usePrefs } from "@/lib/storage/prefs";
import { Icon } from "@/components/ui/Icon";

const BTN =
  "tap inline-flex items-center gap-1.5 rounded-full border border-leaf-edge bg-surface px-3 text-ink hover:bg-sky aria-pressed:bg-periwinkle";

/**
 * Tamil read-aloud controls for one kural. Mounted only when a Tamil voice is available
 * (see AudioSlot); every action starts from a click or key press, never on load.
 */
export function AudioControls({
  kural,
  meaning,
}: {
  kural: Kural;
  meaning: { text: string; lang: string } | null;
}) {
  const { t } = useT();
  const { rate } = usePrefs();
  const state = useAudioState();
  const meaningSupport = useAudioSupport(meaning?.lang ?? "en");
  const mine = state.jobId?.endsWith(`-${kural.n}`) ?? false;
  const active = mine && (state.status === "speaking" || state.status === "starting");
  const paused = mine && state.status === "paused";

  const start = (job: ReturnType<typeof jobs.kural>) => {
    audio.setRate(rate);
    audio.play(job);
  };

  const onPlay = () => {
    if (active) audio.pause();
    else if (paused) audio.resume();
    else start(jobs.kural(kural));
  };

  return (
    <div
      role="group"
      aria-label={t("audio.group")}
      data-audio
      className="flex flex-wrap items-center gap-2"
    >
      <button type="button" onClick={onPlay} aria-pressed={active} className={BTN}>
        <Icon name={active ? "pause" : "play"} />
        {active ? t("audio.pause") : paused ? t("audio.resume") : t("audio.play")}
      </button>
      <button
        type="button"
        onClick={() => start(jobs.words(kural))}
        aria-pressed={mine && state.jobId?.startsWith("words-") && active}
        className={BTN}
      >
        {t("audio.words")}
      </button>
      {meaning && meaningSupport === "available" ? (
        <button
          type="button"
          onClick={() => start(jobs.all(kural, meaning))}
          aria-pressed={mine && state.jobId?.startsWith("all-") && active}
          className={BTN}
        >
          {t("audio.all")}
        </button>
      ) : null}
      {mine && state.status !== "idle" ? (
        <button type="button" onClick={() => audio.stop()} className={BTN}>
          <Icon name="stop" />
          {t("audio.stop")}
        </button>
      ) : null}
      <label className="tap inline-flex items-center gap-2">
        <span>{t("audio.speed")}</span>
        <select
          value={rate}
          onChange={(e) => {
            const r = Number(e.target.value);
            updatePrefs({ rate: r });
            audio.setRate(r);
          }}
          className="tap rounded-full border border-leaf-edge bg-surface px-2"
        >
          {RATES.map((r) => (
            <option key={r} value={r}>
              {r}×
            </option>
          ))}
        </select>
      </label>
      <p role="status" className="sr-only">
        {mine && state.status === "speaking"
          ? t("audio.playing", { label: t("kural.label", { n: kural.n }) })
          : paused
            ? t("audio.paused")
            : ""}
      </p>
    </div>
  );
}

"use client";

import { audio } from "@/lib/audio/controller";
import { useAudioState, useAudioSupport } from "@/lib/audio/hooks";
import { jobs } from "@/lib/audio/jobs";
import { useT } from "@/lib/i18n/use-t";
import { usePrefs } from "@/lib/storage/prefs";
import { Icon } from "@/components/ui/Icon";

/** "Listen to the meaning" in its own language; absent from the DOM when that language has no voice. */
export function MeaningAudioButton({ n, text, lang }: { n: number; text: string; lang: string }) {
  const support = useAudioSupport(lang);
  const state = useAudioState();
  const { rate } = usePrefs();
  const { t } = useT();
  if (support !== "available") return null;
  const id = jobs.meaning(n, text, lang).id;
  const playing =
    state.jobId === id && (state.status === "speaking" || state.status === "starting");
  return (
    <button
      type="button"
      data-audio
      aria-pressed={playing}
      onClick={() => {
        if (playing) return audio.stop();
        audio.setRate(rate);
        audio.play(jobs.meaning(n, text, lang));
      }}
      className="tap mt-2 inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-3 text-ink hover:bg-sky"
    >
      <Icon name={playing ? "stop" : "play"} />
      {playing ? t("audio.stop") : t("audio.meaning")}
    </button>
  );
}

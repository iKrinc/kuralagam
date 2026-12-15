"use client";

import { useEffect } from "react";
import { useT } from "@/lib/i18n/use-t";
import { setSoundEnabled } from "@/lib/sound/engine";
import { updatePrefs, usePrefs } from "@/lib/storage/prefs";

/** Mute switch shown on every game screen; also keeps the sound engine in sync with the preference. */
export function SoundToggle() {
  const { sound } = usePrefs();
  const { t } = useT();
  useEffect(() => setSoundEnabled(sound), [sound]);
  return (
    <button
      type="button"
      aria-pressed={sound}
      onClick={() => updatePrefs({ sound: !sound })}
      className="tap inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3 text-ink hover:bg-lavender"
    >
      <svg
        viewBox="0 0 24 24"
        className="size-5"
        aria-hidden="true"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      >
        <path d="M4 9h4l5-4v14l-5-4H4z" />
        {sound ? (
          <path d="M16 9a4 4 0 0 1 0 6M18.5 6.5a7.5 7.5 0 0 1 0 11" />
        ) : (
          <path d="m16 9 5 6m0-6-5 6" />
        )}
      </svg>
      {sound ? t("game.soundOn") : t("game.soundOff")}
    </button>
  );
}

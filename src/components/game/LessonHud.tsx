"use client";

import { useT } from "@/lib/i18n/use-t";
import { Sprite } from "./Sprite";

export type KiliMood = "start" | "good" | "combo" | "slip" | "done";

/**
 * Kili the parrot sits beside the leaf and reacts to each tap. The bubble repeats what the craft's
 * own status line already announces, so it is hidden from screen readers to avoid saying it twice.
 */
export function Kili({ mood, combo, beat }: { mood: KiliMood; combo: number; beat: number }) {
  const { t } = useT();
  const line = mood === "combo" ? t("kili.combo", { n: combo }) : t(`kili.${mood}` as "kili.start");
  return (
    <div className="flex items-end gap-2" aria-hidden="true">
      <span key={`k-${beat}`} className={`kili inline-block ${mood === "slip" ? "kili-tilt" : ""}`}>
        <Sprite name="kili" className="size-14 sm:size-16" />
      </span>
      <p
        key={`b-${beat}`}
        className="bubble relative max-w-56 rounded-2xl border border-line bg-surface px-3 py-2 text-ink"
        style={{ fontSize: "var(--step--1)" }}
      >
        {line}
      </p>
    </div>
  );
}

/** The streak flame grows with each correct tap in a row; a "+1" floats up on every catch. */
export function ComboFlame({ combo }: { combo: number }) {
  const { t } = useT();
  const size = Math.min(1 + combo * 0.08, 1.8);
  return (
    <div className="relative flex items-center gap-1.5" data-combo={combo}>
      <span
        aria-hidden="true"
        className="relative inline-block size-10 transition-transform"
        style={{ transform: `scale(${combo > 0 ? size : 0.8})` }}
      >
        <Sprite name="lamp" className="absolute inset-0 size-10" />
        {combo > 0 ? <Sprite name="flame" className="flicker absolute inset-0 size-10" /> : null}
      </span>
      <span className="font-semibold tabular-nums text-ink">{t("hud.combo", { n: combo })}</span>
      {combo > 0 ? (
        <span
          key={combo}
          aria-hidden="true"
          className="float-up absolute -top-3 start-6 text-kumkum"
        >
          +1
        </span>
      ) : null}
    </div>
  );
}

/** Buy a hint with ink. Absent its cost in ink, it says so instead of failing silently. */
export function HintButton({
  ink,
  cost,
  onHint,
  disabled,
}: {
  ink: number;
  cost: number;
  onHint: () => void;
  disabled: boolean;
}) {
  const { t } = useT();
  const short = ink < cost;
  return (
    <button
      type="button"
      onClick={onHint}
      disabled={disabled || short}
      title={short ? t("hud.noInk") : undefined}
      className="tap inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-4 text-ink disabled:opacity-70"
    >
      <Sprite name="stylus" className="size-5" />
      {t("hud.hint", { cost })}
      {short ? <span className="sr-only">{t("hud.noInk")}</span> : null}
    </button>
  );
}

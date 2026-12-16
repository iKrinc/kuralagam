"use client";

import { AudioSlot } from "@/components/audio/AudioSlot";
import { HumanRecitation } from "@/components/audio/HumanRecitation";
import type { Kural } from "@/lib/data/schema";
import { useT } from "@/lib/i18n/use-t";
import { OlaiLeaf } from "./OlaiLeaf";

/**
 * The Kural-of-the-day ritual, steps one and two: the day's leaf unfurls whole, to be read aloud
 * or heard (with whatever voice this device has; nothing is shown when it has none), then etched.
 */
export function RitualIntro({ kural, onEtch }: { kural: Kural; onEtch: () => void }) {
  const { t } = useT();
  return (
    <div className="rise grid gap-5">
      <p className="text-center text-ink-muted">{t("ritual.hear")}</p>
      <OlaiLeaf label={t("ritual.open")}>
        <span className="block">{kural.l1}</span>
        <span className="block">{kural.l2}</span>
      </OlaiLeaf>
      <div className="grid justify-items-center gap-3">
        <AudioSlot kural={kural} />
        <HumanRecitation n={kural.n} />
      </div>
      <button
        type="button"
        onClick={onEtch}
        className="tap mx-auto rounded-full bg-kumkum px-8 font-semibold text-surface"
      >
        {t("ritual.etch")}
      </button>
    </div>
  );
}

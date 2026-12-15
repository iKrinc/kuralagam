"use client";

import { useId } from "react";
import type { Kural } from "@/lib/data/schema";
import { recordLanguageRead } from "@/lib/game/store";
import { useT } from "@/lib/i18n/use-t";
import { SCRIPTS, transliterate, type TargetScript } from "@/lib/script/transliterate";
import { updatePrefs, usePrefs } from "@/lib/storage/prefs";

/**
 * "Read the couplet in your script": the original Tamil sounds, letter for letter, in Devanagari,
 * Telugu, Kannada, Malayalam or ISO Latin. Not a translation — said plainly under the text.
 */
export function ScriptView({ kural }: { kural: Kural }) {
  const { t } = useT();
  const { script } = usePrefs();
  const id = useId();
  const chosen = SCRIPTS.find((s) => s.id === script);

  return (
    <div className="no-print grid gap-2">
      <label htmlFor={id} className="inline-flex flex-wrap items-center gap-2 text-ink-muted">
        {t("script.label")}
        <select
          id={id}
          value={script}
          onChange={(e) => {
            const next = e.target.value as TargetScript | "none";
            updatePrefs({ script: next });
            if (next !== "none") recordLanguageRead(`script:${next}`);
          }}
          className="tap rounded-full border border-leaf-edge bg-surface px-3 text-ink"
        >
          <option value="none">{t("script.none")}</option>
          {SCRIPTS.map((s) => (
            <option key={s.id} value={s.id}>
              {s.native === s.name ? s.name : `${s.native} · ${s.name}`}
            </option>
          ))}
        </select>
      </label>
      {chosen ? (
        <div className="rise">
          <p
            lang={chosen.bcp47}
            className="text-ink"
            style={{ fontSize: "var(--step-2)", lineHeight: 1.8 }}
          >
            <span className="block">{transliterate(kural.l1, chosen.id)}</span>
            <span className="block">{transliterate(kural.l2, chosen.id)}</span>
          </p>
          <p className="text-ink-muted" style={{ fontSize: "var(--step--1)" }}>
            {t("script.note", { script: chosen.name })}
          </p>
        </div>
      ) : null}
    </div>
  );
}

"use client";

import { useEffect, useState } from "react";
import { loadMeaningIndex, loadMeanings } from "@/lib/data/client";
import type { Kural } from "@/lib/data/schema";
import { recordLanguageRead, useGame } from "@/lib/game/store";
import { useT } from "@/lib/i18n/use-t";
import { getLanguage } from "@/lib/languages";
import { SCRIPTS, transliterate } from "@/lib/script/transliterate";
import { rustle } from "@/lib/sound/engine";
import { Sprite } from "./Sprite";

type Reading =
  | { kind: "script"; id: string; lang: string; label: string; lines: [string, string] }
  | { kind: "meaning"; id: string; lang: string; label: string; text: string; dir?: string }
  | { kind: "error"; id: string; label: string };

/**
 * Read across (பல மொழி): read the same leaf in another script, or its meaning in another
 * language. Each new one stamps a language seal (it counts toward "Many tongues"). Scripts are
 * rendered letter for letter on the device; meanings load only when asked for.
 */
export function ReadAcross({ kural, lang }: { kural: Kural; lang: string }) {
  const { t } = useT();
  const game = useGame();
  const [langs, setLangs] = useState<string[]>([]);
  const [reading, setReading] = useState<Reading | null>(null);
  const seen = new Set(game.stats.languagesRead);

  useEffect(() => {
    let live = true;
    void loadMeaningIndex().then((idx) => {
      if (!live || !idx) return;
      setLangs(
        Object.entries(idx)
          .filter(([code, v]) => code !== lang && v.chapters.includes(kural.ch))
          .map(([code]) => code),
      );
    });
    return () => {
      live = false;
    };
  }, [kural.ch, lang]);

  const stamp = (key: string) => {
    rustle();
    recordLanguageRead(key);
  };

  const openScript = (id: (typeof SCRIPTS)[number]["id"]) => {
    const s = SCRIPTS.find((x) => x.id === id)!;
    stamp(`script:${id}`);
    setReading({
      kind: "script",
      id: `script:${id}`,
      lang: s.bcp47,
      label: s.native,
      lines: [transliterate(kural.l1, id), transliterate(kural.l2, id)],
    });
  };

  const openMeaning = async (code: string) => {
    const language = getLanguage(code);
    const label = language?.nativeName ?? code;
    const list = await loadMeanings(code, kural.ch).catch(() => null);
    const m = list?.find((x) => x.n === kural.n);
    if (!m) return setReading({ kind: "error", id: code, label });
    stamp(code);
    setReading({ kind: "meaning", id: code, lang: code, label, text: m.text, dir: language?.dir });
  };

  const chip = (key: string, label: string, chipLang: string, onClick: () => void) => (
    <li key={key}>
      <button
        type="button"
        lang={chipLang}
        aria-pressed={reading?.id === key}
        onClick={onClick}
        className="tap inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-3 text-ink aria-pressed:bg-sky"
      >
        {seen.has(key) ? <Sprite name="seal" className="size-4" /> : null}
        {label}
      </button>
    </li>
  );

  return (
    <section aria-labelledby={`across-${kural.n}`} className="grid gap-3">
      <h3 id={`across-${kural.n}`} className="font-semibold text-ink">
        {t("craft.across")}{" "}
        <span className="font-normal text-ink-muted">
          · {t("craft.acrossSeals", { n: game.stats.languagesRead.length })}
        </span>
      </h3>
      <p id={`across-scripts-${kural.n}`} className="text-ink-muted">
        {t("craft.acrossScripts")}
      </p>
      <ul aria-labelledby={`across-scripts-${kural.n}`} className="flex flex-wrap gap-2">
        {SCRIPTS.map((s) => chip(`script:${s.id}`, s.native, s.bcp47, () => openScript(s.id)))}
      </ul>
      {langs.length ? (
        <>
          <p id={`across-langs-${kural.n}`} className="text-ink-muted">
            {t("craft.acrossLangs")}
          </p>
          <ul aria-labelledby={`across-langs-${kural.n}`} className="flex flex-wrap gap-2">
            {langs.map((code) =>
              chip(code, getLanguage(code)?.nativeName ?? code, code, () => void openMeaning(code)),
            )}
          </ul>
        </>
      ) : null}
      <div aria-live="polite">
        {reading?.kind === "script" ? (
          <figure
            key={reading.id}
            className="rise card rounded-[var(--radius-card)] border border-line bg-surface p-4"
          >
            <figcaption className="mb-1 text-ink-muted" style={{ fontSize: "var(--step--1)" }}>
              {t("craft.acrossScript", { script: reading.label })}
            </figcaption>
            <p
              lang={reading.lang}
              className="text-ink"
              style={{ fontSize: "var(--step-1)", lineHeight: 1.8 }}
            >
              <span className="block">{reading.lines[0]}</span>
              <span className="block">{reading.lines[1]}</span>
            </p>
          </figure>
        ) : reading?.kind === "meaning" ? (
          <figure
            key={reading.id}
            className="rise card rounded-[var(--radius-card)] border border-line bg-surface p-4"
          >
            <figcaption className="mb-1 text-ink-muted" style={{ fontSize: "var(--step--1)" }}>
              {t("craft.acrossMeaning", { language: reading.label })}
            </figcaption>
            <p
              lang={reading.lang}
              dir={reading.dir}
              className="text-ink"
              style={{ lineHeight: 1.8 }}
            >
              {reading.text}
            </p>
          </figure>
        ) : reading?.kind === "error" ? (
          <p className="text-ink-muted">{t("craft.acrossError", { language: reading.label })}</p>
        ) : null}
      </div>
    </section>
  );
}

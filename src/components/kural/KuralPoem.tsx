"use client";

import type { Kural } from "@/lib/data/schema";
import { useT } from "@/lib/i18n/use-t";
import { usePrefs } from "@/lib/storage/prefs";
import { PoemWords } from "./PoemWords";

/**
 * The Tamil couplet, always lang="ta" and the largest text on the page, with an optional
 * transliteration underneath. Words become speak buttons when a Tamil voice is available.
 */
export function KuralPoem({
  kural,
  size = "lg",
  headingLevel,
}: {
  kural: Kural;
  size?: "lg" | "md";
  headingLevel?: 2 | 3;
}) {
  const { translit } = usePrefs();
  const { t } = useT();
  const poemSize = size === "lg" ? "var(--poem)" : "var(--step-2)";
  const Heading = headingLevel ? (`h${headingLevel}` as const) : null;
  const lines = (
    <span
      lang="ta"
      className="block font-poem font-medium tracking-[0.005em]"
      style={{ fontSize: poemSize, lineHeight: 1.75 }}
    >
      <PoemWords kural={kural} />
    </span>
  );
  return (
    <div>
      {Heading ? <Heading className="sr-only">{t("kural.label", { n: kural.n })}</Heading> : null}
      <blockquote aria-label={t("kural.poem")} className="m-0">
        {lines}
      </blockquote>
      {translit ? (
        <p
          lang="ta-Latn"
          className="mt-3 text-ink-muted italic"
          style={{ fontSize: size === "lg" ? "var(--step-1)" : "var(--step-0)", lineHeight: 1.6 }}
        >
          <span className="block">{kural.tr1}</span>
          <span className="block">{kural.tr2}</span>
        </p>
      ) : null}
    </div>
  );
}

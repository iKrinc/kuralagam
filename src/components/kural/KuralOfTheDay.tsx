"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { loadChapterKurals, loadMeanings } from "@/lib/data/client";
import { kuralOfTheDay } from "@/lib/data/kural-of-day";
import { chapterOf } from "@/lib/data/constants";
import type { Kural, Meaning } from "@/lib/data/schema";
import { useT } from "@/lib/i18n/use-t";
import { AudioSlot } from "@/components/audio/AudioSlot";
import { KuralLeaf, type Tint } from "./KuralLeaf";
import { KuralPoem } from "./KuralPoem";
import { LabelledMeaning } from "./MeaningText";

type Pick = { kural: Kural; meaning: Meaning | undefined; paal: Tint };

const paalOf = (ch: number): Tint => (ch <= 38 ? 1 : ch <= 108 ? 2 : 3);

/** Same kural for everyone today. Pre-rendered with the build day's kural; swaps on the client if the day differs. */
export function KuralOfTheDay({ initial }: { initial: Pick }) {
  const { t } = useT();
  const [pick, setPick] = useState(initial);

  useEffect(() => {
    const n = kuralOfTheDay(new Date());
    if (n === initial.kural.n) return;
    const ch = chapterOf(n);
    let live = true;
    Promise.all([loadChapterKurals(ch), loadMeanings("en", ch).catch(() => null)])
      .then(([kurals, meanings]) => {
        const kural = kurals.find((k) => k.n === n);
        if (live && kural)
          setPick({ kural, meaning: meanings?.find((m) => m.n === n), paal: paalOf(ch) });
      })
      .catch(() => undefined);
    return () => {
      live = false;
    };
  }, [initial.kural.n]);

  return (
    <section aria-labelledby="kotd">
      <h2
        id="kotd"
        className="mb-3 font-semibold text-ink-muted"
        style={{ fontSize: "var(--step-1)" }}
      >
        {t("home.kotd")} · <span className="tabular-nums">{pick.kural.n}</span>
      </h2>
      <KuralLeaf.Root tint={pick.paal}>
        <KuralPoem kural={pick.kural} />
        {pick.meaning ? (
          <LabelledMeaning
            meaning={pick.meaning}
            lang="en"
            className="mt-4 max-w-3xl text-[length:var(--step-1)]"
          />
        ) : null}
        <KuralLeaf.Footer>
          <Link
            href={`/kural/${pick.kural.n}`}
            className="tap inline-flex items-center font-semibold"
          >
            {t("kural.label", { n: pick.kural.n })} →
          </Link>
          <AudioSlot
            kural={pick.kural}
            meaning={pick.meaning ? { text: pick.meaning.text, lang: "en" } : null}
          />
        </KuralLeaf.Footer>
      </KuralLeaf.Root>
    </section>
  );
}

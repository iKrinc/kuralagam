"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { loadMeanings } from "@/lib/data/client";
import { kuralOfTheDay } from "@/lib/data/kural-of-day";
import { chapterOf } from "@/lib/data/constants";
import { KuralsRT } from "@/lib/data/runtime-schemas";
import type { Kural } from "@/lib/data/schema";
import { useT } from "@/lib/i18n/use-t";
import { AudioSlot } from "@/components/audio/AudioSlot";
import { KuralLeaf, type Tint } from "./KuralLeaf";
import { KuralPoem } from "./KuralPoem";

type Pick = { kural: Kural; meaning: string | undefined; paal: Tint };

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
    Promise.all([fetch(`/data/ta/${ch}.json`).then((r) => r.json()), loadMeanings("en", ch)])
      .then(([kurals, meanings]) => {
        const kural = KuralsRT.parse(kurals).find((k) => k.n === n);
        if (live && kural)
          setPick({ kural, meaning: meanings?.find((m) => m.n === n)?.text, paal: paalOf(ch) });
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
          <p lang="en" className="mt-4 max-w-3xl text-ink" style={{ fontSize: "var(--step-1)" }}>
            {pick.meaning}
          </p>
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
            meaning={pick.meaning ? { text: pick.meaning, lang: "en" } : null}
          />
        </KuralLeaf.Footer>
      </KuralLeaf.Root>
    </section>
  );
}

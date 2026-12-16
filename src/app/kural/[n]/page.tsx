import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Breadcrumb } from "@/components/chapter/Breadcrumb";
import { KuralActions } from "@/components/kural/KuralActions";
import { KuralLeaf, type Tint } from "@/components/kural/KuralLeaf";
import { KuralPager } from "@/components/kural/KuralPager";
import { KuralPoem } from "@/components/kural/KuralPoem";
import { MeaningPanel } from "@/components/kural/MeaningPanel";
import { ScriptView } from "@/components/kural/ScriptView";
import { TranslationVerse } from "@/components/kural/TranslationVerse";
import { TranslitToggle } from "@/components/kural/TranslitToggle";
import { AudioSlot } from "@/components/audio/AudioSlot";
import { HumanRecitation } from "@/components/audio/HumanRecitation";
import { KURAL_COUNT, chapterOf } from "@/lib/data/schema";
import {
  getChapterKurals,
  getKural,
  getMeaning,
  getSources,
  getStructure,
  getTranslation,
} from "@/lib/data/server";
import { Msg } from "@/lib/i18n/use-t";

export const dynamicParams = false;

/** G. U. Pope's 1886 English verse, verified against scans (docs/SOURCES.md, Phase E). */
const POPE = "pope-1886-en";

export function generateStaticParams() {
  return Array.from({ length: KURAL_COUNT }, (_, i) => ({ n: String(i + 1) }));
}

function parse(n: string): number | null {
  const v = Number(n);
  return /^\d{1,4}$/u.test(n) && v >= 1 && v <= KURAL_COUNT ? v : null;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ n: string }>;
}): Promise<Metadata> {
  const n = parse((await params).n);
  if (!n) return {};
  const k = getKural(n)!;
  const meaning = getMeaning("en", n, chapterOf(n))?.text;
  return {
    title: `Kural ${n} · ${k.l1}`,
    description: `${k.l1} ${k.l2} — ${meaning ?? ""}`.slice(0, 300),
    alternates: { canonical: `/kural/${n}` },
    openGraph: { title: `திருக்குறள் ${n}`, description: `${k.l1} ${k.l2}`, url: `/kural/${n}` },
  };
}

export default async function KuralPage({ params }: { params: Promise<{ n: string }> }) {
  const n = parse((await params).n);
  if (!n) notFound();
  const kural = getKural(n)!;
  const structure = getStructure();
  const chapter = structure.chapters[kural.ch - 1]!;
  const english = getMeaning("en", n, kural.ch);
  const siblings = getChapterKurals(kural.ch);
  const sources = getSources();

  return (
    <div className="grid gap-6 lg:grid-cols-[14rem_minmax(0,1fr)_16rem] xl:gap-10">
      <aside className="hidden lg:block" aria-label={chapter.en}>
        <div className="sticky top-20">
          <p className="mb-2 font-semibold" lang="ta">
            {chapter.ta}
          </p>
          <ol className="grid gap-1">
            {siblings.map((s) => (
              <li key={s.n}>
                <Link
                  href={`/kural/${s.n}`}
                  aria-current={s.n === n ? "page" : undefined}
                  className={`tap flex items-center gap-2 rounded-lg px-2 no-underline ${s.n === n ? "bg-periwinkle/60 font-semibold text-ink" : "text-ink-muted hover:bg-sky/60"}`}
                >
                  <span className="w-10 tabular-nums">{s.n}</span>
                  <span lang="ta" className="truncate">
                    {s.l1.split(" ")[0]}
                  </span>
                </Link>
              </li>
            ))}
          </ol>
        </div>
      </aside>

      <div className="grid min-w-0 gap-6">
        <Breadcrumb structure={structure} chapter={chapter} />
        <h1 className="font-semibold text-ink-muted" style={{ fontSize: "var(--step-1)" }}>
          <Msg k="kural.label" vars={{ n }} />
        </h1>
        <div id="poem-swipe">
          <KuralLeaf.Root tint={chapter.paal as Tint}>
            <KuralPoem kural={kural} />
            <KuralLeaf.Footer>
              <TranslitToggle />
              <AudioSlot
                kural={kural}
                meaning={english ? { text: english.text, lang: "en" } : null}
              />
              <HumanRecitation n={n} />
            </KuralLeaf.Footer>
          </KuralLeaf.Root>
        </div>
        <ScriptView kural={kural} />
        <MeaningPanel n={n} chapter={kural.ch} english={english} sources={sources} />
        <TranslationVerse
          verse={getTranslation(POPE).get(n)}
          source={sources.find((s) => s.id === POPE)}
        />
        <KuralPager n={n} swipeTarget="poem-swipe" />
      </div>

      <aside className="grid content-start gap-4" aria-label="Actions">
        <KuralActions kural={kural} meaning={english?.text} />
        <p className="text-ink-muted" style={{ fontSize: "var(--step--1)" }}>
          <Msg k="kural.keyboardHint" />
        </p>
      </aside>
    </div>
  );
}

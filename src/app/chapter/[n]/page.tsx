import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Breadcrumb } from "@/components/chapter/Breadcrumb";
import { KuralLeaf, type Tint } from "@/components/kural/KuralLeaf";
import { KuralPoem } from "@/components/kural/KuralPoem";
import { LabelledMeaning } from "@/components/kural/MeaningText";
import { Icon } from "@/components/ui/Icon";
import { LabelledNav } from "@/components/ui/Labelled";
import { CHAPTER_COUNT } from "@/lib/data/schema";
import { getChapterKurals, getMeanings, getStructure } from "@/lib/data/server";
import { Msg } from "@/lib/i18n/use-t";

export const dynamicParams = false;

export function generateStaticParams() {
  return Array.from({ length: CHAPTER_COUNT }, (_, i) => ({ n: String(i + 1) }));
}

function parse(n: string): number | null {
  const v = Number(n);
  return /^\d{1,3}$/u.test(n) && v >= 1 && v <= CHAPTER_COUNT ? v : null;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ n: string }>;
}): Promise<Metadata> {
  const n = parse((await params).n);
  if (!n) return {};
  const c = getStructure().chapters[n - 1]!;
  return {
    title: `Chapter ${n} · ${c.ta} (${c.en})`,
    description: `Thirukkural chapter ${n}, ${c.ta} — ${c.en}: kurals ${c.first}–${c.last} with plain meanings.`,
    alternates: { canonical: `/chapter/${n}` },
  };
}

export default async function ChapterPage({ params }: { params: Promise<{ n: string }> }) {
  const n = parse((await params).n);
  if (!n) notFound();
  const structure = getStructure();
  const chapter = structure.chapters[n - 1]!;
  const kurals = getChapterKurals(n);
  const meanings = new Map(getMeanings("en", n).map((m) => [m.n, m]));
  const link =
    "tap inline-flex items-center gap-1 rounded-full border border-line bg-surface px-4 text-ink no-underline hover:bg-sky";

  return (
    <div className="mx-auto grid max-w-3xl gap-6">
      <Breadcrumb structure={structure} chapter={chapter} />
      <header>
        <p className="text-ink-muted">
          <Msg k="chapter.label" vars={{ n }} />
        </p>
        <h1 className="font-semibold" style={{ fontSize: "var(--step-3)" }}>
          <span lang="ta">{chapter.ta}</span> <span className="text-ink-muted">· {chapter.en}</span>
        </h1>
      </header>
      <ol aria-label={chapter.en} className="grid gap-5">
        {kurals.map((k) => (
          <li key={k.n} style={{ contentVisibility: "auto", containIntrinsicSize: "auto 16rem" }}>
            <KuralLeaf.Root tint={chapter.paal as Tint} size="md">
              <KuralPoem kural={k} size="md" headingLevel={2} />
              {meanings.has(k.n) ? (
                <LabelledMeaning meaning={meanings.get(k.n)!} lang="en" className="mt-3" />
              ) : null}
              <KuralLeaf.Footer>
                <Link href={`/kural/${k.n}`} className="tap inline-flex items-center gap-1">
                  <Msg k="kural.label" vars={{ n: k.n }} />
                  <Icon name="chevron-right" className="size-4" />
                </Link>
              </KuralLeaf.Footer>
            </KuralLeaf.Root>
          </li>
        ))}
      </ol>
      <LabelledNav k="chapter.nav" className="flex justify-between gap-2">
        {n > 1 ? (
          <Link href={`/chapter/${n - 1}`} className={link} rel="prev">
            <Icon name="chevron-left" />
            <Msg k="chapter.prev" />
          </Link>
        ) : (
          <span />
        )}
        {n < CHAPTER_COUNT ? (
          <Link href={`/chapter/${n + 1}`} className={link} rel="next">
            <Msg k="chapter.next" />
            <Icon name="chevron-right" />
          </Link>
        ) : null}
      </LabelledNav>
    </div>
  );
}

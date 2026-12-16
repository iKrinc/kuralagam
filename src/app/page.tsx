import Link from "next/link";
import { PlayInvite } from "@/components/game/PlayInvite";
import { KuralOfTheDay } from "@/components/kural/KuralOfTheDay";
import type { Tint } from "@/components/kural/KuralLeaf";
import { Landscape } from "@/components/scene/Landscape";
import { SearchForm } from "@/components/search/SearchForm";
import { HomeActions } from "@/components/ui/HomeActions";
import { kuralOfTheDay } from "@/lib/data/kural-of-day";
import { getKural, getMeaning, getStructure } from "@/lib/data/server";
import { Msg } from "@/lib/i18n/use-t";

const BOOK_TINT = { 1: "bg-sky/60", 2: "bg-periwinkle/50", 3: "bg-blush/70" } as const;

export default function HomePage() {
  const n = kuralOfTheDay(new Date());
  const kural = getKural(n)!;
  const structure = getStructure();
  const paal = structure.chapters[kural.ch - 1]!.paal as Tint;

  return (
    <div className="grid gap-10">
      <Landscape>
        <div className="grid max-w-2xl gap-4">
          <h1 className="font-semibold" style={{ fontSize: "var(--step-3)", lineHeight: 1.25 }}>
            <span lang="ta" className="block">
              எல்லோருக்குமான திருக்குறள்
            </span>
            <span className="block text-ink-muted" style={{ fontSize: "var(--step-1)" }}>
              <Msg k="app.tagline" />
            </span>
          </h1>
          <SearchForm />
          <HomeActions />
        </div>
      </Landscape>

      <PlayInvite />

      <KuralOfTheDay initial={{ kural, meaning: getMeaning("en", n, kural.ch)?.text, paal }} />

      <section aria-labelledby="books" className="reveal">
        <h2 id="books" className="mb-4 font-semibold" style={{ fontSize: "var(--step-2)" }}>
          <Msg k="home.browseBooks" />
        </h2>
        <ul className="grid gap-4 md:grid-cols-3">
          {structure.paals.map((p) => {
            const first = structure.chapters[p.firstChapter - 1]!.first;
            const last = structure.chapters[p.lastChapter - 1]!.last;
            return (
              <li key={p.n}>
                <Link
                  href={`/browse#paal-${p.n}`}
                  className={`card flex h-full flex-col gap-1 rounded-[var(--radius-card)] border border-line p-5 text-ink no-underline hover:border-ring ${BOOK_TINT[p.n]}`}
                >
                  <span lang="ta" className="font-semibold" style={{ fontSize: "var(--step-2)" }}>
                    {p.ta}
                  </span>
                  <span className="font-semibold">
                    <Msg k={`paal.${p.n}`} />
                  </span>
                  <span className="text-ink-muted">
                    <Msg k="book.chapters" vars={{ count: p.lastChapter - p.firstChapter + 1 }} /> ·{" "}
                    <Msg k="book.kurals" vars={{ first, last }} />
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}

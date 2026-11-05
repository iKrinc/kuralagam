import type { Metadata } from "next";
import { ChapterCard } from "@/components/chapter/ChapterCard";
import { getStructure } from "@/lib/data/server";
import { Msg } from "@/lib/i18n/use-t";

export const metadata: Metadata = {
  title: "Browse",
  description: "All 133 chapters of the Thirukkural by book (Virtue, Wealth, Love) and section.",
  alternates: { canonical: "/browse" },
};

export default function BrowsePage() {
  const s = getStructure();
  return (
    <div className="grid gap-10">
      <header>
        <h1 className="font-semibold" style={{ fontSize: "var(--step-3)" }}>
          <Msg k="browse.title" />
        </h1>
        <p className="mt-2 max-w-2xl text-ink-muted">
          <Msg k="browse.intro" />
        </p>
      </header>
      {s.paals.map((p) => (
        <section
          key={p.n}
          id={`paal-${p.n}`}
          aria-labelledby={`paal-h-${p.n}`}
          className="scroll-mt-24"
        >
          <h2
            id={`paal-h-${p.n}`}
            className="flex flex-wrap items-baseline gap-x-3 font-semibold"
            style={{ fontSize: "var(--step-2)" }}
          >
            <span lang="ta">{p.ta}</span>
            <span className="text-ink-muted">
              <Msg k={`paal.${p.n}`} />
            </span>
          </h2>
          {s.iyals
            .filter((i) => i.paal === p.n)
            .map((i) => (
              <section
                key={i.n}
                id={`iyal-${i.n}`}
                aria-labelledby={`iyal-h-${i.n}`}
                className="mt-6 scroll-mt-24"
              >
                <h3
                  id={`iyal-h-${i.n}`}
                  className="mb-3 flex flex-wrap items-baseline gap-x-2 font-semibold"
                >
                  <span lang="ta">{i.ta}</span>
                  <span className="font-normal text-ink-muted">{i.en}</span>
                </h3>
                <ul className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 md:grid-cols-3 xl:grid-cols-4">
                  {s.chapters
                    .filter((c) => c.iyal === i.n)
                    .map((c) => (
                      <ChapterCard key={c.n} chapter={c} />
                    ))}
                </ul>
              </section>
            ))}
        </section>
      ))}
    </div>
  );
}

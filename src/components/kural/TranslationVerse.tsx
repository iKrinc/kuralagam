import type { Source, Verse } from "@/lib/data/schema";
import { Msg } from "@/lib/i18n/use-t";
import { SourceBadge } from "./SourceBadge";

/**
 * A human verse translation in the translator's own lines (G. U. Pope, 1886), rendered on the
 * server into the static HTML: no fetch, no client JS, readable without JavaScript. Shown only
 * for kurals whose text was checked against scans of the printed book (scripts/pope-verify.ts).
 */
export function TranslationVerse({
  verse,
  source,
}: {
  verse: Verse | undefined;
  source: Source | undefined;
}) {
  if (!verse || !source) return null;
  return (
    <section
      aria-labelledby="verse-heading"
      className="card rounded-[var(--radius-card)] border border-line bg-surface p-5 sm:p-6"
    >
      <h2 id="verse-heading" className="mb-3 font-semibold" style={{ fontSize: "var(--step-1)" }}>
        <Msg k="verse.title" vars={{ author: source.author, year: source.year ?? "" }} />
      </h2>
      <blockquote
        lang="en"
        cite={source.url}
        className="font-poem border-s-4 border-periwinkle ps-4 leading-relaxed text-ink"
        style={{ fontSize: "var(--step-1)" }}
      >
        {verse.lines.map((line, i) => (
          // Pope indents the second line of each couplet; keep his layout.
          <span key={i} className={`block ${i % 2 === 1 ? "ps-6" : ""}`}>
            {line}
          </span>
        ))}
      </blockquote>
      <p className="mt-3 text-ink-muted" style={{ fontSize: "var(--step--1)" }}>
        <Msg k="verse.checked" />{" "}
        <a href={source.url} target="_blank" rel="noopener noreferrer" className="tap">
          <Msg k="verse.scan" />
        </a>
      </p>
      <SourceBadge source={source} language={undefined} n={verse.n} />
    </section>
  );
}

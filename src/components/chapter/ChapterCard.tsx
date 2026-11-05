import Link from "next/link";
import type { Chapter } from "@/lib/data/schema";

const TINT = { 1: "bg-sky/55", 2: "bg-periwinkle/45", 3: "bg-blush/60" } as const;

export function ChapterCard({ chapter }: { chapter: Chapter }) {
  return (
    <li>
      <Link
        href={`/chapter/${chapter.n}`}
        className={`card flex h-full min-h-24 flex-col justify-between gap-2 rounded-[var(--radius-card)] border border-line p-4 text-ink no-underline transition-colors hover:border-ring ${TINT[chapter.paal]}`}
      >
        <span className="flex items-baseline justify-between gap-2">
          <span lang="ta" className="font-semibold" style={{ fontSize: "var(--step-1)" }}>
            {chapter.ta}
          </span>
          <span className="tabular-nums text-ink-muted">{chapter.n}</span>
        </span>
        <span className="text-ink-muted">
          {chapter.en}
          <span className="block tabular-nums" style={{ fontSize: "var(--step--1)" }}>
            {chapter.first}–{chapter.last}
          </span>
        </span>
      </Link>
    </li>
  );
}

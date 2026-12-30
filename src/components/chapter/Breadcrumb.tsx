import Link from "next/link";
import type { Chapter, Structure } from "@/lib/data/schema";
import { LabelledNav } from "@/components/ui/Labelled";
import { Msg } from "@/lib/i18n/use-t";

export function Breadcrumb({ structure, chapter }: { structure: Structure; chapter: Chapter }) {
  const iyal = structure.iyals.find((i) => i.n === chapter.iyal);
  return (
    <LabelledNav
      k="kural.breadcrumb"
      className="text-ink-muted"
      style={{ fontSize: "var(--step--1)" }}
    >
      <ol className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <li>
          <Link href={`/browse#paal-${chapter.paal}`} className="tap inline-flex items-center">
            <Msg k={`paal.${chapter.paal}`} />
          </Link>
        </li>
        <li aria-hidden="true">›</li>
        <li>
          <Link
            href={`/browse#iyal-${chapter.iyal}`}
            className="tap inline-flex items-center"
            lang="ta"
          >
            {iyal?.ta}
          </Link>
        </li>
        <li aria-hidden="true">›</li>
        <li>
          <Link href={`/chapter/${chapter.n}`} className="tap inline-flex items-center gap-1">
            <span>{chapter.n}.</span>
            <span lang="ta">{chapter.ta}</span>
            <span>({chapter.en})</span>
          </Link>
        </li>
      </ol>
    </LabelledNav>
  );
}

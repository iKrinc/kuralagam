import type { Metadata } from "next";
import { LibraryView } from "@/components/game/LibraryView";
import { getStructure } from "@/lib/data/server";

export const metadata: Metadata = {
  title: "Play — the palm-leaf library",
  description:
    "Learn the Thirukkural by heart as a scribe restoring a palm-leaf library: etch, mend and bind leaves, keep your lamp lit, gather the flowers of the five lands.",
  alternates: { canonical: "/play" },
};

export default function PlayPage() {
  const s = getStructure();
  const halls = s.paals.map((p) => ({
    n: p.n,
    ta: p.ta,
    chapters: s.chapters
      .filter((c) => c.paal === p.n)
      .map(({ n, ta, en, paal }) => ({ n, ta, en, paal })),
  }));
  return <LibraryView halls={halls} />;
}

import type { Metadata } from "next";
import { StudyView } from "@/components/study/StudyView";
import { getStructure } from "@/lib/data/server";

export const metadata: Metadata = {
  title: "Study",
  description: "Flashcards for every chapter of the Thirukkural.",
  alternates: { canonical: "/study" },
};

export default function StudyPage() {
  const chapters = getStructure().chapters.map(({ n, ta, en, paal }) => ({ n, ta, en, paal }));
  return <StudyView chapters={chapters} />;
}

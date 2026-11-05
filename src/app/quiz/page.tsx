import type { Metadata } from "next";
import { QuizView } from "@/components/study/QuizView";
import { getStructure } from "@/lib/data/server";

export const metadata: Metadata = {
  title: "Quiz",
  description: "Short quizzes on the Thirukkural: complete the missing word, match the meaning.",
  alternates: { canonical: "/quiz" },
};

export default function QuizPage() {
  const chapters = getStructure().chapters.map(({ n, ta, en }) => ({ n, ta, en }));
  return <QuizView chapters={chapters} />;
}

import type { Metadata } from "next";
import { LessonView } from "@/components/game/LessonView";

export const metadata: Metadata = { title: "Lesson", robots: { index: false } };

export default function LessonPage() {
  return <LessonView />;
}

"use client";

import type { Kural, Meaning } from "@/lib/data/schema";
import { useShownMeaning } from "@/lib/data/use-shown-meaning";
import { AudioSlot } from "./AudioSlot";

/** Kural page audio: "Read all" speaks the meaning the reader is looking at. */
export function KuralAudio({ kural, english }: { kural: Kural; english: Meaning | undefined }) {
  return <AudioSlot kural={kural} meaning={useShownMeaning(kural.n, english)} />;
}

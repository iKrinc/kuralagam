"use client";

import { useAudioSupport } from "@/lib/audio/hooks";
import type { Kural } from "@/lib/data/schema";
import { AudioControls } from "./AudioControls";

/**
 * Capability gate (CLAUDE.md §3.3): when Tamil cannot be spoken, or support is still unknown,
 * nothing at all is rendered — no disabled buttons, no empty row. Controls appear when voices arrive.
 */
export function AudioSlot({
  kural,
  meaning = null,
}: {
  kural: Kural;
  meaning?: { text: string; lang: string } | null;
}) {
  const support = useAudioSupport("ta");
  if (support !== "available") return null;
  return <AudioControls kural={kural} meaning={meaning} />;
}

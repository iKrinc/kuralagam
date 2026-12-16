"use client";

import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { audio as speech } from "@/lib/audio/controller";
import { KURAL_COUNT } from "@/lib/data/constants";
import { useT } from "@/lib/i18n/use-t";
import { z } from "@/lib/zod-mini";

// A human Tamil recitation (LibriVox, public domain) for kurals a listener has verified
// (scripts/audio-review.ts → scripts/audio-apply.ts). Capability-gated like all audio
// (CLAUDE.md §3.3): nothing renders unless this kural has a verified clip AND the browser can
// play Ogg Opus. A clip that fails to load removes the control.

const IndexSchema = z.object({
  reader: z.string().check(z.maxLength(80)),
  license: z.string().check(z.maxLength(80)),
  url: z.string().check(z.regex(/^https:\/\/[^\s]{1,200}$/u)),
  kurals: z.array(z.number().check(z.int(), z.minimum(1), z.maximum(KURAL_COUNT))),
});
type Index = { reader: string; license: string; url: string; kurals: number[] };

let indexPromise: Promise<Index | null> | null = null;
function loadIndex(): Promise<Index | null> {
  indexPromise ??= fetch("/audio/ta.json")
    .then((r) => (r.ok ? r.json() : null))
    .then((j: unknown) => {
      const parsed = IndexSchema.safeParse(j);
      return parsed.success ? parsed.data : null;
    })
    .catch(() => null);
  return indexPromise;
}

const canPlayOpus = () =>
  typeof Audio !== "undefined" && new Audio().canPlayType('audio/ogg; codecs="opus"') !== "";

export function HumanRecitation({ n }: { n: number }) {
  const { t } = useT();
  const [credit, setCredit] = useState<Index | null>(null);
  const [playing, setPlaying] = useState(false);
  const el = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    let live = true;
    if (canPlayOpus())
      void loadIndex().then((idx) => {
        if (live && idx?.kurals.includes(n)) setCredit(idx);
      });
    return () => {
      live = false;
      el.current?.pause();
      el.current = null;
      setCredit(null);
      setPlaying(false);
    };
  }, [n]);

  useEffect(() => {
    const stop = () => el.current?.pause();
    window.addEventListener("pagehide", stop);
    return () => window.removeEventListener("pagehide", stop);
  }, []);

  if (!credit) return null;

  const toggle = () => {
    if (!el.current) {
      const a = new Audio(`/audio/ta/${n}.opus`);
      a.onplay = () => setPlaying(true);
      a.onpause = () => setPlaying(false);
      a.onended = () => setPlaying(false);
      a.onerror = () => setCredit(null); // fallback: the control disappears
      el.current = a;
    }
    if (el.current.paused) {
      speech.stop(); // one voice at a time
      void el.current.play().catch(() => setPlaying(false));
    } else el.current.pause();
  };

  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
      <button
        type="button"
        onClick={toggle}
        aria-pressed={playing}
        className="tap inline-flex items-center gap-2 rounded-full border border-line bg-surface px-4 font-semibold text-ink"
      >
        <Icon name={playing ? "pause" : "play"} />
        {t("recitation.play")}
      </button>
      <span className="text-ink-muted" style={{ fontSize: "var(--step--1)" }}>
        {t("recitation.credit", { reader: credit.reader })}{" "}
        <a href={credit.url} rel="noopener noreferrer" target="_blank">
          LibriVox
        </a>
      </span>
    </div>
  );
}

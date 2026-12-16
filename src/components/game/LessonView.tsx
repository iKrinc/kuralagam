"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { CHAPTER_COUNT, chapterOf, chapterRange } from "@/lib/data/constants";
import { loadMeanings } from "@/lib/data/client";
import type { Kural, Meaning } from "@/lib/data/schema";
import { useMeaningLanguages } from "@/lib/data/use-meaning-languages";
import { epochDay, isDue, pickLeaves, type LeafState } from "@/lib/game/rules";
import { lessonStars } from "@/lib/game/quests";
import {
  finishLesson,
  gameStore,
  recordCombo,
  recordCraft,
  spendInk,
  useGame,
  type LessonResult,
} from "@/lib/game/store";
import { bell } from "@/lib/sound/engine";
import { useT } from "@/lib/i18n/use-t";
import { loadChapterKurals } from "@/lib/search/client";
import { BindCard } from "./BindCard";
import { CatchCraft } from "./CatchCraft";
import { EtchCraft, type CraftResult } from "./EtchCraft";
import { ComboFlame, HintButton, Kili, type KiliMood } from "./LessonHud";
import { LessonSummary } from "./LessonSummary";
import { MendCraft } from "./MendCraft";
import { SoundToggle } from "./SoundToggle";

type Mode = { kind: "bundle"; bundle: number } | { kind: "review" };
type Step = { n: number; craft: "etch" | "mend" | "catch" };
type Loaded = {
  steps: Step[];
  kurals: Map<number, Kural>;
  bundles: Map<number, Kural[]>;
  meanings: Map<number, Meaning>;
};

const noop = () => () => undefined;
/** A lesson's mistakes budget: finishing with four or more slips counts as "not yet remembered". */
const REMEMBERED_MAX_MISTAKES = 3;
const HINT_COST = 5;
/** Combo lengths at which Kili cheers. */
const CHEERS = new Set([3, 5, 8, 12, 16, 20, 25, 30]);

/**
 * Vary the crafts: new leaves are mostly etched, with every third one caught from the wind;
 * leaves already etched alternate between mending and catching.
 */
function craftFor(tier: number, i: number, n: number, round: number): Step["craft"] {
  if (tier >= 2) return (n + round) % 2 === 0 ? "mend" : "catch";
  return i % 3 === 1 ? "catch" : "etch";
}

/** The lesson mode from the URL as a stable string ("review" or "b<n>"); validated against an allowlist. */
function useModeKey(): string | null {
  return useSyncExternalStore(
    noop,
    () => {
      const q = new URLSearchParams(window.location.search);
      if (q.get("review") === "1") return "review";
      const b = Number(q.get("bundle"));
      return Number.isInteger(b) && b >= 1 && b <= CHAPTER_COUNT ? `b${b}` : "b1";
    },
    () => null,
  );
}

function parseMode(raw: string | null): Mode | null {
  if (raw === "review") return { kind: "review" };
  if (typeof raw === "string" && raw.startsWith("b"))
    return { kind: "bundle", bundle: Number(raw.slice(1)) };
  return null;
}

async function load(mode: Mode, lang: string, round: number): Promise<Loaded> {
  const g = gameStore.get();
  const today = epochDay(new Date());
  const leaves = g.leaves as Record<string, LeafState>;
  let numbers: number[];
  if (mode.kind === "review") {
    numbers = Object.entries(leaves)
      .filter(([, l]) => isDue(l, today))
      .sort((a, b) => a[1].due - b[1].due)
      .slice(0, 5)
      .map(([n]) => Number(n));
  } else {
    const [first, last] = chapterRange(mode.bundle);
    const all = Array.from({ length: last - first + 1 }, (_, i) => first + i);
    numbers = pickLeaves(all, leaves, today, 3 + (round % 2));
  }
  const chapters = [...new Set(numbers.map(chapterOf))];
  const [shards, meaningShards] = await Promise.all([
    Promise.all(chapters.map(loadChapterKurals)),
    Promise.all(
      chapters.map(
        async (c) =>
          (await loadMeanings(lang, c).catch(() => null)) ??
          (await loadMeanings("en", c).catch(() => null)) ??
          [],
      ),
    ),
  ]);
  const bundles = new Map(chapters.map((c, i) => [c, shards[i]!]));
  const kurals = new Map(shards.flat().map((k) => [k.n, k]));
  const meanings = new Map(meaningShards.flat().map((m) => [m.n, m]));
  const steps = numbers.map((n, i) => ({
    n,
    craft: craftFor(leaves[n]?.tier ?? 0, i, n, round),
  }));
  return { steps, kurals, bundles, meanings };
}

export function LessonView() {
  const { t } = useT();
  const modeKey = useModeKey();
  const mode = useMemo(() => parseMode(modeKey), [modeKey]);
  const [lang] = useMeaningLanguages();
  const [round, setRound] = useState(0);
  const [data, setData] = useState<{ key: string; value: Loaded } | null>(null);
  const [index, setIndex] = useState(0);
  const [binding, setBinding] = useState(false);
  const [result, setResult] = useState<LessonResult | null>(null);
  const [before] = useState(() => gameStore.get());
  const game = useGame();
  const [combo, setCombo] = useState(0);
  const [mood, setMood] = useState<KiliMood>("start");
  const [beat, setBeat] = useState(0);
  const [cheer, setCheer] = useState(0);
  const [hint, setHint] = useState(0);
  const [slips, setSlips] = useState(0);
  const say = (m: KiliMood) => {
    setMood(m);
    setBeat((b) => b + 1);
  };

  const onTap = (correct: boolean) => {
    if (!correct) {
      setCombo(0);
      say("slip");
      return;
    }
    const next = combo + 1;
    setCombo(next);
    recordCombo(next);
    if (CHEERS.has(next)) {
      setCheer(next);
      say("combo");
    } else if (mood === "slip") say("good");
  };

  const onHint = () => {
    if (!spendInk(HINT_COST)) return;
    bell();
    setHint((h) => h + 1);
  };
  const key = `${modeKey}:${lang}:${round}`;

  useEffect(() => {
    if (!mode) return;
    let live = true;
    load(mode, lang ?? "en", round)
      .then((value) => live && setData({ key, value }))
      .catch(() => undefined);
    return () => {
      live = false;
    };
  }, [mode, lang, round, key]);

  const loaded = data?.key === key ? data.value : null;
  const step = loaded?.steps[index];
  const kural = step ? loaded.kurals.get(step.n) : undefined;
  const header = useMemo(
    () =>
      mode?.kind === "bundle"
        ? t("game.bundle", { n: mode.bundle })
        : t("game.review", { count: loaded?.steps.length ?? 0 }),
    [mode, loaded, t],
  );

  const onCraftDone = ({ mistakes }: CraftResult) => {
    if (!step) return;
    recordCraft(step.n, step.craft, mistakes <= REMEMBERED_MAX_MISTAKES, mistakes);
    setSlips((x) => x + mistakes);
    say("done");
    setBinding(true);
  };

  const onNext = () => {
    setBinding(false);
    if (!loaded) return;
    if (index + 1 < loaded.steps.length) {
      setIndex(index + 1);
      say("start");
      return;
    }
    let bundleComplete = false;
    if (mode?.kind === "bundle") {
      const [first, last] = chapterRange(mode.bundle);
      const leaves = gameStore.get().leaves;
      bundleComplete = Array.from({ length: last - first + 1 }, (_, i) => first + i).every(
        (n) => (leaves[n]?.tier ?? 0) >= 2,
      );
    }
    setResult(finishLesson(before, { bundleComplete }));
  };

  const again = () => {
    setResult(null);
    setIndex(0);
    setSlips(0);
    setCombo(0);
    say("start");
    setRound((r) => r + 1);
  };

  return (
    <div className="mx-auto grid max-w-3xl gap-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-semibold" style={{ fontSize: "var(--step-2)" }}>
            {header}
          </h1>
          {loaded && !result && step ? (
            <p className="text-ink-muted">
              {t("craft.leaf", { n: index + 1, total: loaded.steps.length })} ·{" "}
              {t(`craft.${step.craft}` as "craft.etch")}
            </p>
          ) : null}
        </div>
        <SoundToggle />
      </header>

      {loaded && !result && step ? (
        <div className="h-2 overflow-hidden rounded-full bg-line" aria-hidden="true">
          <div
            className="h-full rounded-full bg-turmeric transition-[width]"
            style={{ width: `${((index + (binding ? 1 : 0)) / loaded.steps.length) * 100}%` }}
          />
        </div>
      ) : null}

      {loaded && !result && step && kural ? (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Kili mood={mood} combo={cheer} beat={beat} />
          <div className="flex flex-wrap items-center gap-3">
            <ComboFlame combo={combo} />
            {!binding ? (
              <HintButton ink={game.ink} cost={HINT_COST} onHint={onHint} disabled={false} />
            ) : null}
          </div>
        </div>
      ) : null}

      {result ? (
        <LessonSummary result={result} again={again} stars={lessonStars(slips)} slips={slips} />
      ) : !loaded ? (
        <p className="min-h-64 text-ink-muted">{t("search.loading")}</p>
      ) : loaded.steps.length === 0 ? (
        <p className="text-ink-muted">{t("game.reviewNone")}</p>
      ) : kural && binding ? (
        <BindCard
          key={`bind-${kural.n}`}
          kural={kural}
          meaning={loaded.meanings.get(kural.n)}
          lang={lang ?? "en"}
          onNext={onNext}
          last={index + 1 === loaded.steps.length}
        />
      ) : kural && step?.craft === "etch" ? (
        <>
          <p className="text-center text-ink-muted">{t("craft.etchHelp")}</p>
          <EtchCraft
            key={`etch-${kural.n}-${round}`}
            kural={kural}
            onDone={onCraftDone}
            onTap={onTap}
            hint={hint}
          />
        </>
      ) : kural && step?.craft === "catch" ? (
        <>
          <p className="text-center text-ink-muted">{t("craft.catchHelp")}</p>
          <CatchCraft
            key={`catch-${kural.n}-${round}`}
            kural={kural}
            onDone={onCraftDone}
            onTap={onTap}
            hint={hint}
          />
        </>
      ) : kural ? (
        <>
          <p className="text-center text-ink-muted">{t("craft.mendHelp")}</p>
          <MendCraft
            key={`mend-${kural.n}-${round}`}
            kural={kural}
            bundle={loaded.bundles.get(kural.ch) ?? []}
            onDone={onCraftDone}
            onTap={onTap}
            hint={hint}
          />
        </>
      ) : null}
    </div>
  );
}

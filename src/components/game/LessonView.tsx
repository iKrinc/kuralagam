"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { chapterRange } from "@/lib/data/constants";
import { useMeaningLanguages } from "@/lib/data/use-meaning-languages";
import { lessonStars } from "@/lib/game/quests";
import {
  claimRitual,
  finishLesson,
  gameStore,
  recordCombo,
  recordCraft,
  spendInk,
  useGame,
  type LessonResult,
} from "@/lib/game/store";
import { useT } from "@/lib/i18n/use-t";
import { bell } from "@/lib/sound/engine";
import { LoadFailed } from "@/components/ui/LoadFailed";
import { BindCard } from "./BindCard";
import { CraftStage } from "./CraftStage";
import type { CraftResult } from "./EtchCraft";
import { ComboFlame, HintButton, Kili, type KiliMood } from "./LessonHud";
import { LessonSummary } from "./LessonSummary";
import { loadLesson, parseMode, readModeKey, type Loaded } from "./lesson-plan";
import { RitualIntro } from "./RitualIntro";
import { SoundToggle } from "./SoundToggle";

const noop = () => () => undefined;
/** A lesson's mistakes budget: finishing with four or more slips counts as "not yet remembered". */
const REMEMBERED_MAX_MISTAKES = 3;
const HINT_COST = 5;
/** Combo lengths at which Kili cheers. */
const CHEERS = new Set([3, 5, 8, 12, 16, 20, 25, 30]);

const useModeKey = () =>
  useSyncExternalStore(
    noop,
    () => readModeKey(window.location.search),
    () => null,
  );

export function LessonView() {
  const { t } = useT();
  const modeKey = useModeKey();
  const mode = useMemo(() => parseMode(modeKey), [modeKey]);
  const [lang] = useMeaningLanguages();
  const [round, setRound] = useState(0);
  const [data, setData] = useState<{ key: string; value: Loaded | null } | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [index, setIndex] = useState(0);
  const [binding, setBinding] = useState(false);
  const [opened, setOpened] = useState(false);
  const [result, setResult] = useState<LessonResult | null>(null);
  const [ritual, setRitual] = useState(0);
  const [before] = useState(() => gameStore.get());
  const game = useGame();
  const [combo, setCombo] = useState(0);
  const [mood, setMood] = useState<KiliMood>("start");
  const [beat, setBeat] = useState(0);
  const [cheer, setCheer] = useState(0);
  const [hint, setHint] = useState(0);
  const [slips, setSlips] = useState(0);
  const [perfectEcho, setPerfectEcho] = useState(false);
  const say = (m: KiliMood) => {
    setMood(m);
    setBeat((b) => b + 1);
  };
  const key = `${modeKey}:${lang}:${round}:${attempt}`;

  useEffect(() => {
    if (!mode) return;
    let live = true;
    loadLesson(mode, lang ?? "en", round)
      .then((value) => live && setData({ key, value }))
      .catch(() => live && setData({ key, value: null }));
    return () => {
      live = false;
    };
  }, [mode, lang, round, key]);

  const loaded = data?.key === key ? data.value : null;
  const failed = data?.key === key && data.value === null;
  const step = loaded?.steps[index];
  const kural = step ? loaded.kurals.get(step.n) : undefined;
  const daily = mode?.kind === "daily";
  const intro = daily && !opened && !result;
  const header =
    mode?.kind === "bundle"
      ? t("game.bundle", { n: mode.bundle })
      : daily
        ? t("ritual.title")
        : t("game.review", { count: loaded?.steps.length ?? 0 });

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

  const onCraftDone = ({ mistakes }: CraftResult) => {
    if (!step) return;
    recordCraft(step.n, step.craft, mistakes <= REMEMBERED_MAX_MISTAKES, mistakes);
    if (step.craft === "echo" && step.voice && mistakes === 0) setPerfectEcho(true);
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
    if (daily) setRitual(claimRitual());
    setResult(finishLesson(before, { bundleComplete, perfectEcho }));
  };

  const again = () => {
    setResult(null);
    setIndex(0);
    setSlips(0);
    setCombo(0);
    setPerfectEcho(false);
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
          {loaded && !result && step && !intro ? (
            <p className="text-ink-muted">
              {t("craft.leaf", { n: index + 1, total: loaded.steps.length })} ·{" "}
              {t(
                `craft.${step.craft === "echo" && !step.voice ? "etch" : step.craft}` as "craft.etch",
              )}
            </p>
          ) : null}
        </div>
        <SoundToggle />
      </header>

      {loaded && !result && step && !intro ? (
        <>
          <div className="h-2 overflow-hidden rounded-full bg-line" aria-hidden="true">
            <div
              className="h-full rounded-full bg-turmeric transition-[width]"
              style={{ width: `${((index + (binding ? 1 : 0)) / loaded.steps.length) * 100}%` }}
            />
          </div>
          {kural ? (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <Kili mood={mood} combo={cheer} beat={beat} />
              <div className="flex flex-wrap items-center gap-3">
                <ComboFlame combo={combo} />
                {!binding && step.craft !== "first" ? (
                  <HintButton ink={game.ink} cost={HINT_COST} onHint={onHint} disabled={false} />
                ) : null}
              </div>
            </div>
          ) : null}
        </>
      ) : null}

      {result ? (
        <LessonSummary
          result={result}
          again={again}
          stars={lessonStars(slips)}
          slips={slips}
          ritual={ritual}
        />
      ) : failed ? (
        <LoadFailed onRetry={() => setAttempt((n) => n + 1)} />
      ) : !loaded ? (
        <p className="min-h-64 text-ink-muted">{t("data.loading")}</p>
      ) : loaded.steps.length === 0 || !step ? (
        <p className="text-ink-muted">{t("game.reviewNone")}</p>
      ) : !kural ? null : intro ? (
        <RitualIntro kural={kural} onEtch={() => setOpened(true)} />
      ) : binding ? (
        <BindCard
          key={`bind-${kural.n}`}
          kural={kural}
          meaning={loaded.meanings.get(kural.n)}
          lang={lang ?? "en"}
          onNext={onNext}
          last={index + 1 === loaded.steps.length}
        />
      ) : (
        <CraftStage
          step={step}
          kural={kural}
          bundle={loaded.bundles.get(kural.ch) ?? []}
          round={round}
          hint={hint}
          onTap={onTap}
          onDone={onCraftDone}
        />
      )}
    </div>
  );
}

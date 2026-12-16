"use client";

import type { Kural } from "@/lib/data/schema";
import { useT } from "@/lib/i18n/use-t";
import { CatchCraft } from "./CatchCraft";
import { EchoCraft } from "./EchoCraft";
import { EtchCraft, type CraftResult } from "./EtchCraft";
import { FirstLettersCraft } from "./FirstLettersCraft";
import { MendCraft } from "./MendCraft";
import type { Step } from "./lesson-plan";

const HELP = {
  etch: "craft.etchHelp",
  mend: "craft.mendHelp",
  catch: "craft.catchHelp",
  echo: "craft.echoHelp",
  first: "craft.firstHelp",
} as const;

/** One craft on one leaf, with its one-line instruction. Echo falls back to Etch without a voice. */
export function CraftStage({
  step,
  kural,
  bundle,
  round,
  hint,
  onTap,
  onDone,
}: {
  step: Step;
  kural: Kural;
  bundle: Kural[];
  round: number;
  hint: number;
  onTap: (correct: boolean) => void;
  onDone: (r: CraftResult) => void;
}) {
  const { t } = useT();
  const key = `${step.craft}-${kural.n}-${round}`;
  const shared = { kural, onDone, onTap, hint };
  const craft = step.craft === "echo" && !step.voice ? "etch" : step.craft;
  return (
    <>
      {craft !== "first" ? <p className="text-center text-ink-muted">{t(HELP[craft])}</p> : null}
      {craft === "etch" ? (
        <EtchCraft key={key} {...shared} />
      ) : craft === "catch" ? (
        <CatchCraft key={key} {...shared} />
      ) : craft === "echo" ? (
        <EchoCraft key={key} {...shared} voice={step.voice!} />
      ) : craft === "first" ? (
        <FirstLettersCraft key={key} {...shared} />
      ) : (
        <MendCraft key={key} {...shared} bundle={bundle} />
      )}
    </>
  );
}

"use client";

import { useSyncExternalStore } from "react";
import { epochDay, lampLit, rankFor, TINAI, tinaiAt } from "@/lib/game/rules";
import type { GameState } from "@/lib/game/store";
import { useT } from "@/lib/i18n/use-t";
import { Sprite } from "./Sprite";

const noop = () => () => undefined;
const TINAI_TINT: Record<string, string> = {
  marutham: "from-[#e1e7c6] to-[#f4d6c8]",
  paalai: "from-[#f3e1ad] to-[#ecc9b5]",
  neythal: "from-[#d6e4e3] to-[#f4d6c8]",
  mullai: "from-[#e1e7c6] to-[#f2e4bf]",
  kurinji: "from-[#dcdcef] to-[#e9dcc0]",
};

/** Rank, ink, lamp, flowers and the current tiṇai ambience. */
export function LibraryStats({ game }: { game: GameState }) {
  const { t, lang } = useT();
  const hour = useSyncExternalStore(
    noop,
    () => new Date().getHours(),
    () => 12,
  );
  const today = useSyncExternalStore(
    noop,
    () => epochDay(new Date()),
    () => 0,
  );
  const tinai = tinaiAt(hour);
  const { rank, next, progress } = rankFor(game.ink);
  const lit = lampLit(game.lamp, today);
  const name = (r: { ta: string; en: string }) => (lang === "ta" ? r.ta : `${r.en} · ${r.ta}`);

  return (
    <section
      aria-label={t("game.rank")}
      className={`relative overflow-hidden rounded-[var(--radius-card)] border border-line bg-gradient-to-br ${TINAI_TINT[tinai.id]} p-5`}
    >
      <Sprite
        name="kolam-corner"
        className="absolute end-2 top-2 size-14 text-laterite opacity-40"
      />
      <p className="mb-4 flex items-center gap-2 text-ink-muted">
        <Sprite name={`flower-${tinai.id}`} className="size-7" />
        <span>
          {t("game.now", { tinai: t(`tinai.${tinai.id}`), land: tinai.land, time: tinai.time })}
        </span>
      </p>
      <div className="grid gap-5 sm:grid-cols-3">
        <div className="flex items-center gap-3">
          <span className="relative inline-grid size-16 shrink-0 place-items-center">
            <Sprite name="seal" className="absolute inset-0 size-16" />
            <span lang="ta" className="relative text-[0.65rem] font-semibold text-surface">
              {rank.ta}
            </span>
          </span>
          <div className="min-w-0 flex-1">
            <p className="font-semibold text-ink">{name(rank)}</p>
            <p className="text-ink-muted">{t("game.ink", { ink: game.ink })}</p>
            <div
              className="mt-1 h-2 overflow-hidden rounded-full bg-surface"
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(progress * 100)}
              aria-label={
                next
                  ? t("game.nextRank", { ink: next.ink - game.ink, rank: name(next) })
                  : name(rank)
              }
            >
              <div
                className="h-full rounded-full bg-turmeric"
                style={{ width: `${progress * 100}%` }}
              />
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <span className="relative inline-block size-16 shrink-0">
            <Sprite name="lamp" className="absolute inset-0 size-16" />
            {lit ? <Sprite name="flame" className="flicker absolute inset-0 size-16" /> : null}
          </span>
          <p className="text-ink">
            {lit ? t("game.lamp", { days: game.lamp.streak }) : t("game.lampOut")}
          </p>
        </div>

        <div>
          <p className="mb-1 text-ink-muted">{t("game.flowers")}</p>
          <ul className="flex gap-1">
            {TINAI.map((f) => {
              const has = game.flowers.includes(f.id);
              return (
                <li key={f.id} title={t(`tinai.${f.id}`)}>
                  <Sprite
                    name={`flower-${f.id}`}
                    className={`size-9 transition ${has ? "" : "opacity-30 grayscale"}`}
                    label={`${t(`tinai.${f.id}`)}${has ? "" : ` — ${t("game.locked")}`}`}
                  />
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </section>
  );
}

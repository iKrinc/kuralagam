import Link from "next/link";
import { Msg } from "@/lib/i18n/use-t";
import { Sprite } from "./Sprite";

/** Home-page invitation into the game. */
export function PlayInvite() {
  return (
    <Link
      href="/play"
      className="olai group relative flex flex-col items-start gap-4 px-7 py-6 text-ink no-underline sm:flex-row sm:items-center sm:px-12"
    >
      <span aria-hidden="true" className="olai-hole start-3" />
      <span aria-hidden="true" className="olai-hole end-3" />
      <span className="relative inline-block size-14 shrink-0">
        <Sprite name="lamp" className="absolute inset-0 size-14" />
        <Sprite name="flame" className="flicker absolute inset-0 size-14" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-semibold" style={{ fontSize: "var(--step-2)" }}>
          <Msg k="game.title" />
        </span>
        <span className="block text-ink-muted">
          <Msg k="game.story" />
        </span>
      </span>
      <span className="tap inline-flex items-center rounded-full bg-kumkum px-6 font-semibold text-surface">
        <Msg k="game.start" />
      </span>
    </Link>
  );
}

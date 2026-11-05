import { Msg } from "@/lib/i18n/use-t";

export function SkipLink() {
  return (
    <a
      href="#main"
      className="tap sr-only rounded-lg bg-surface px-4 py-3 font-semibold text-ink focus:not-sr-only focus:fixed focus:start-3 focus:top-3 focus:z-50"
    >
      <Msg k="nav.skip" />
    </a>
  );
}

"use client";

import { useT } from "@/lib/i18n/use-t";
import { updatePrefs, usePrefs } from "@/lib/storage/prefs";

export function TranslitToggle() {
  const { translit } = usePrefs();
  const { t } = useT();
  return (
    <label className="tap inline-flex cursor-pointer items-center gap-2">
      <input
        type="checkbox"
        role="switch"
        checked={translit}
        onChange={(e) => updatePrefs({ translit: e.target.checked })}
        className="size-4 accent-[var(--ring)]"
      />
      {t("kural.showTranslit")}
    </label>
  );
}

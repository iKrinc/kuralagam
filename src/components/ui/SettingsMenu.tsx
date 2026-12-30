"use client";

import { useEffect, useSyncExternalStore } from "react";
import { voiceStore } from "@/lib/audio/voices";
import { useT } from "@/lib/i18n/use-t";
import {
  THEMES,
  UI_LANGS,
  updatePrefs,
  usePrefs,
  type Theme,
  type UiLang,
} from "@/lib/storage/prefs";
import { Icon } from "./Icon";
import { Sheet } from "./Sheet";

const UI_LANG_NAMES: Record<UiLang, { name: string; lang: string }> = {
  en: { name: "English", lang: "en" },
  ta: { name: "தமிழ்", lang: "ta" },
};

const THEME_SWATCH: Record<Theme, string> = { light: "#fbfcff", sepia: "#f8f3e8", dusk: "#45435a" };

/** Theme and interface-language settings; keeps <html data-theme lang> in sync. */
export function SettingsMenu() {
  const { theme, uiLang, onlineVoices } = usePrefs();
  const { voices } = useSyncExternalStore(
    voiceStore.subscribe,
    voiceStore.get,
    voiceStore.getServer,
  );
  const hasOnlineVoices = voices.some((v) => !v.localService);
  const { t } = useT();

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.documentElement.lang = uiLang;
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute("content", THEME_SWATCH[theme]);
  }, [theme, uiLang]);

  return (
    <Sheet
      title={t("nav.menu")}
      trigger={(open) => (
        <button
          type="button"
          onClick={open}
          className="tap inline-flex items-center justify-center rounded-full border border-line bg-surface px-3 text-ink hover:bg-sky"
          aria-label={t("nav.menu")}
        >
          <Icon name="globe" />
        </button>
      )}
    >
      {(close) => (
        <div className="overflow-y-auto p-4">
          <fieldset>
            <legend className="mb-2 font-semibold">{t("settings.theme")}</legend>
            <div className="grid gap-1">
              {THEMES.map((value) => (
                <label
                  key={value}
                  className="tap flex cursor-pointer items-center gap-3 rounded-lg px-2 hover:bg-sky/60"
                >
                  <input
                    type="radio"
                    name="theme"
                    value={value}
                    checked={theme === value}
                    onChange={() => updatePrefs({ theme: value })}
                    className="size-4 accent-[var(--ring)]"
                  />
                  <span
                    aria-hidden="true"
                    className="size-5 rounded-full border border-line"
                    style={{ background: THEME_SWATCH[value] }}
                  />
                  {t(`settings.theme.${value}`)}
                </label>
              ))}
            </div>
          </fieldset>
          <fieldset className="mt-4">
            <legend className="mb-2 font-semibold">{t("settings.uiLang")}</legend>
            <div className="grid grid-cols-2 gap-1">
              {UI_LANGS.map((value) => (
                <label
                  key={value}
                  className="tap flex cursor-pointer items-center gap-2 rounded-lg px-2 hover:bg-sky/60"
                >
                  <input
                    type="radio"
                    name="ui-lang"
                    value={value}
                    checked={uiLang === value}
                    onChange={() => updatePrefs({ uiLang: value })}
                    className="size-4 accent-[var(--ring)]"
                  />
                  <span lang={UI_LANG_NAMES[value].lang}>{UI_LANG_NAMES[value].name}</span>
                </label>
              ))}
            </div>
          </fieldset>
          {hasOnlineVoices ? (
            <div className="mt-4">
              <label className="tap flex cursor-pointer items-center gap-3 rounded-lg px-2 font-semibold hover:bg-sky/60">
                <input
                  type="checkbox"
                  checked={onlineVoices}
                  aria-describedby="online-voices-help"
                  onChange={(e) => updatePrefs({ onlineVoices: e.target.checked })}
                  className="size-4 shrink-0 accent-[var(--ring)]"
                />
                {t("settings.onlineVoices")}
              </label>
              <p id="online-voices-help" className="px-2 text-ink-muted">
                {t("settings.onlineVoicesHelp")}
              </p>
            </div>
          ) : null}
          <button
            type="button"
            onClick={close}
            className="tap mt-4 rounded-full bg-periwinkle px-5 font-semibold text-ink"
          >
            {t("lang.done")}
          </button>
        </div>
      )}
    </Sheet>
  );
}

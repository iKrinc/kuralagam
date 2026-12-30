"use client";

import { useId, useMemo, useState } from "react";
import { clearQueryLang } from "@/lib/data/use-meaning-languages";
import { useT } from "@/lib/i18n/use-t";
import { LANGUAGES, MAX_SIDE_BY_SIDE, getLanguage, type Language } from "@/lib/languages";
import { updatePrefs, usePrefs } from "@/lib/storage/prefs";
import { Icon } from "@/components/ui/Icon";
import { Sheet } from "@/components/ui/Sheet";

/**
 * Searchable multi-select of meaning languages (up to three side by side), grouped by tier, names
 * in their own script. Languages without data yet are listed but not selectable.
 */
export function LanguagePicker({
  selected,
  available,
}: {
  selected: string[];
  available: ReadonlySet<string>;
}) {
  const { t } = useT();
  const { experimental } = usePrefs();
  const [query, setQuery] = useState("");
  const searchId = useId();
  const primary = getLanguage(selected[0] ?? "en");

  // The visible text must be part of the button's name (WCAG 2.5.3), so voice control can use it.
  const visibleName = `${primary?.nativeName}${selected.length > 1 ? ` +${selected.length - 1}` : ""}`;
  const englishNames = selected.map((c) => getLanguage(c)?.englishName ?? c).join(", ");
  const buttonName =
    visibleName === englishNames ? visibleName : `${visibleName} (${englishNames})`;

  const groups = useMemo(() => {
    const q = query.trim().toLowerCase();
    const visible = LANGUAGES.filter(
      (l) =>
        (experimental || l.quality !== "experimental" || selected.includes(l.code)) &&
        (!q || [l.code, l.englishName, l.nativeName].some((s) => s.toLowerCase().includes(q))),
    );
    return ([1, 2, 3] as const)
      .map((tier) => ({ tier, items: visible.filter((l) => l.tier === tier) }))
      .filter((g) => g.items.length);
  }, [query, experimental, selected]);

  const toggle = (code: string) => {
    const next = selected.includes(code) ? selected.filter((c) => c !== code) : [...selected, code];
    if (next.length === 0 || next.length > MAX_SIDE_BY_SIDE) return;
    updatePrefs({ langs: next });
    clearQueryLang();
  };

  return (
    <Sheet
      title={t("lang.choose")}
      trigger={(open) => (
        <button
          type="button"
          onClick={open}
          className="tap inline-flex items-center gap-2 rounded-full border border-line bg-surface px-4 text-ink hover:bg-sky"
          aria-label={`${t("meaning.language")}: ${buttonName}`}
        >
          <Icon name="globe" />
          <span lang={primary?.code}>{primary?.nativeName}</span>
          {selected.length > 1 ? (
            <span className="text-ink-muted"> +{selected.length - 1}</span>
          ) : null}
        </button>
      )}
    >
      {(close) => (
        <>
          <div className="border-b border-line p-3">
            <label htmlFor={searchId} className="sr-only">
              {t("lang.search")}
            </label>
            <input
              id={searchId}
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value.slice(0, 40))}
              placeholder={t("lang.search")}
              className="tap w-full rounded-lg border border-line bg-bg px-3"
              autoComplete="off"
            />
            <p
              className="mt-1 text-ink-muted"
              aria-live="polite"
              style={{ fontSize: "var(--step--1)" }}
            >
              {t("lang.selectedCount", { count: selected.length, max: MAX_SIDE_BY_SIDE })}
            </p>
          </div>
          <div className="flex-1 overflow-y-auto p-2">
            {groups.length === 0 ? (
              <p className="p-3 text-ink-muted">{t("lang.none", { query })}</p>
            ) : null}
            {groups.map((g) => (
              <fieldset key={g.tier} className="mb-2">
                <legend
                  className="px-2 pt-2 font-semibold text-ink-muted"
                  style={{ fontSize: "var(--step--1)" }}
                >
                  {t(`lang.tier${g.tier}`)}
                </legend>
                {g.items.map((l) => (
                  <LanguageOption
                    key={l.code}
                    language={l}
                    checked={selected.includes(l.code)}
                    hasData={available.has(l.code)}
                    full={selected.length >= MAX_SIDE_BY_SIDE}
                    onToggle={toggle}
                  />
                ))}
              </fieldset>
            ))}
          </div>
          <div className="flex items-center justify-between gap-2 border-t border-line p-3">
            <label
              className="tap flex cursor-pointer items-center gap-2"
              style={{ fontSize: "var(--step--1)" }}
            >
              <input
                type="checkbox"
                checked={experimental}
                onChange={(e) => updatePrefs({ experimental: e.target.checked })}
                className="size-4 accent-[var(--ring)]"
              />
              {t("lang.showExperimental")}
            </label>
            <button
              type="button"
              onClick={close}
              className="tap rounded-full bg-periwinkle px-4 font-semibold text-ink"
            >
              {t("lang.done")}
            </button>
          </div>
        </>
      )}
    </Sheet>
  );
}

function LanguageOption({
  language: l,
  checked,
  hasData,
  full,
  onToggle,
}: {
  language: Language;
  checked: boolean;
  hasData: boolean;
  full: boolean;
  onToggle: (code: string) => void;
}) {
  const { t } = useT();
  const disabled = !hasData || (full && !checked);
  return (
    <label
      className={`tap flex items-center gap-3 rounded-lg px-2 ${disabled ? "opacity-70" : "cursor-pointer hover:bg-sky/60"}`}
    >
      <input
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={() => onToggle(l.code)}
        className="size-4 accent-[var(--ring)]"
      />
      <span className="flex-1">
        <span lang={l.code} dir={l.dir} className="font-medium">
          {l.nativeName}
        </span>
        {l.nativeName !== l.englishName ? (
          <span className="ms-2 text-ink-muted">{l.englishName}</span>
        ) : null}
      </span>
      {!hasData ? (
        <span className="text-ink-muted" style={{ fontSize: "var(--step--1)" }}>
          {t("lang.noData")}
        </span>
      ) : null}
      {l.quality === "experimental" ? (
        <span
          className="chip rounded-full bg-blush px-2 text-ink"
          style={{ fontSize: "var(--step--1)" }}
        >
          β
        </span>
      ) : null}
    </label>
  );
}

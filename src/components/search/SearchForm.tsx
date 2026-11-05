"use client";

import { useId } from "react";
import { useT } from "@/lib/i18n/use-t";
import { Icon } from "@/components/ui/Icon";

/** A plain GET form to /search, so it works before hydration and without JavaScript. */
export function SearchForm({
  defaultValue = "",
  focusOnLoad = false,
  onInput,
}: {
  defaultValue?: string;
  focusOnLoad?: boolean;
  onInput?: (q: string) => void;
}) {
  const { t } = useT();
  const id = useId();
  return (
    <form
      role="search"
      action="/search"
      method="get"
      className="flex w-full max-w-xl gap-2"
      onSubmit={onInput ? (e) => e.preventDefault() : undefined}
    >
      <label htmlFor={id} className="sr-only">
        {t("home.searchLabel")}
      </label>
      <input
        id={id}
        name="q"
        type="search"
        defaultValue={defaultValue}
        maxLength={80}
        placeholder={t("home.searchPlaceholder")}
        autoComplete="off"
        // eslint-disable-next-line jsx-a11y/no-autofocus -- only on the dedicated search page, where focusing the field is the expected behaviour
        autoFocus={focusOnLoad}
        onChange={onInput ? (e) => onInput(e.target.value) : undefined}
        data-search-input
        className="tap min-w-0 flex-1 rounded-full border border-line bg-surface px-5 text-ink placeholder:text-ink-muted"
      />
      <button
        type="submit"
        className="tap inline-flex items-center gap-2 rounded-full bg-periwinkle px-5 font-semibold text-ink"
      >
        <Icon name="search" />
        <span className="sr-only sm:not-sr-only">{t("home.searchButton")}</span>
      </button>
    </form>
  );
}

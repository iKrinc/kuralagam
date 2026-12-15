"use client";

import { useRouter } from "next/navigation";
import { useId, useState } from "react";
import { KURAL_COUNT } from "@/lib/data/constants";
import { useT } from "@/lib/i18n/use-t";

/** Number field that jumps to a kural; also works without JS by submitting to /search?q=<n>. */
export function JumpToKural() {
  const { t } = useT();
  const router = useRouter();
  const id = useId();
  const [value, setValue] = useState("");
  const n = Number(value);
  const valid = Number.isInteger(n) && n >= 1 && n <= KURAL_COUNT;
  return (
    <form
      action="/search"
      method="get"
      className="flex flex-wrap items-end gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        if (valid) router.push(`/kural/${n}`);
      }}
    >
      <label htmlFor={id} className="grid gap-1">
        <span>{t("notFound.jumpLabel")}</span>
        <input
          id={id}
          name="q"
          type="number"
          inputMode="numeric"
          min={1}
          max={KURAL_COUNT}
          value={value}
          onChange={(e) => setValue(e.target.value.slice(0, 4))}
          className="tap w-40 rounded-full border border-line bg-surface px-4"
          required
        />
      </label>
      <button type="submit" className="tap rounded-full bg-periwinkle px-5 font-semibold text-ink">
        {t("notFound.go")}
      </button>
    </form>
  );
}

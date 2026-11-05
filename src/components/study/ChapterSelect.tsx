"use client";

import { useId } from "react";
import { useT } from "@/lib/i18n/use-t";

export function ChapterSelect({
  value,
  onChange,
  names,
}: {
  value: number;
  onChange: (c: number) => void;
  names: { n: number; ta: string; en: string }[];
}) {
  const { t } = useT();
  const id = useId();
  return (
    <label htmlFor={id} className="grid gap-1">
      <span className="font-semibold">{t("study.chapter")}</span>
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="tap rounded-full border border-line bg-surface px-3"
      >
        {names.map((c) => (
          <option key={c.n} value={c.n}>
            {c.n}. {c.ta} — {c.en}
          </option>
        ))}
      </select>
    </label>
  );
}

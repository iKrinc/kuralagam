"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { loadChapterKurals } from "@/lib/data/client";
import { chapterOf } from "@/lib/data/constants";
import type { Kural } from "@/lib/data/schema";
import { useT } from "@/lib/i18n/use-t";
import {
  exportFavourites,
  favouritesStore,
  parseFavouritesFile,
  toggleFavourite,
  useFavourites,
} from "@/lib/storage/library";
import { Icon } from "./Icon";
import { LoadFailed } from "./LoadFailed";
import { toast } from "./Toaster";

const BTN =
  "tap inline-flex items-center gap-2 rounded-full border border-line bg-surface px-4 text-ink hover:bg-sky";

export function FavouritesView() {
  const { t, lang } = useT();
  const list = useFavourites();
  const [kurals, setKurals] = useState<Map<number, Kural>>(new Map());
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let live = true;
    const chapters = [...new Set(list.map(chapterOf))];
    Promise.all(chapters.map(loadChapterKurals))
      .then((all) => {
        if (!live) return;
        setKurals(new Map(all.flat().map((k) => [k.n, k])));
        setFailed(false);
      })
      .catch(() => live && setFailed(true));
    return () => {
      live = false;
    };
  }, [list, attempt]);

  const onExport = () => {
    const blob = new Blob([exportFavourites(list)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "kuralagam-favourites.json";
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 4000);
  };

  const onImport = async (file: File | undefined) => {
    if (!file) return;
    const merged = parseFavouritesFile(await file.text(), list);
    if (!merged) return toast(t("fav.importFailed"), lang);
    favouritesStore.set(merged);
    toast(favouritesStore.isPersisting() ? t("fav.imported") : t("fav.notSaved"), lang);
  };

  return (
    <div className="grid gap-6">
      <h1 className="font-semibold" style={{ fontSize: "var(--step-3)" }}>
        {t("fav.title")}
      </h1>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={onExport}
          disabled={list.length === 0}
          className={`${BTN} disabled:opacity-60`}
        >
          <Icon name="download" />
          {t("fav.export")}
        </button>
        <label
          className={`${BTN} cursor-pointer focus-within:outline-3 focus-within:outline-offset-2 focus-within:outline-ring`}
        >
          {t("fav.import")}
          <input
            type="file"
            accept="application/json,.json"
            className="sr-only"
            onChange={(e) => void onImport(e.target.files?.[0])}
          />
        </label>
      </div>
      {failed ? <LoadFailed onRetry={() => setAttempt((n) => n + 1)} /> : null}
      {list.length === 0 ? <p className="text-ink-muted">{t("fav.empty")}</p> : null}
      <ul className="grid gap-3">
        {list.map((n) => {
          const k = kurals.get(n);
          return (
            <li
              key={n}
              className="card flex items-start justify-between gap-3 rounded-[var(--radius-card)] border border-line bg-surface p-4"
            >
              <Link href={`/kural/${n}`} className="min-w-0 flex-1 text-ink no-underline">
                <span className="block text-ink-muted tabular-nums">{t("kural.label", { n })}</span>
                {k ? (
                  <span lang="ta" className="block font-poem" style={{ fontSize: "var(--step-1)" }}>
                    {k.l1}
                    <br />
                    {k.l2}
                  </span>
                ) : null}
              </Link>
              <button
                type="button"
                onClick={() => toggleFavourite(n)}
                aria-label={`${t("actions.unfavourite")}: ${t("kural.label", { n })}`}
                className="tap inline-flex items-center justify-center rounded-full text-ink hover:bg-blush"
              >
                <Icon name="heart-filled" />
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

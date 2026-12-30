"use client";

import { useState } from "react";
import { isAiMeaning } from "@/lib/data/meaning";
import type { Kural, Meaning } from "@/lib/data/schema";
import { useShownMeaning } from "@/lib/data/use-shown-meaning";
import { useT } from "@/lib/i18n/use-t";
import { copyText, kuralAsText, shareLink } from "@/lib/share/clipboard";
import { favouritesStore, toggleFavourite, useFavourites } from "@/lib/storage/library";
import { SITE_URL } from "@/lib/site";
import { Icon } from "@/components/ui/Icon";
import { toast } from "@/components/ui/Toaster";
import { ShareImageButton } from "./ShareImageButton";

const BUTTON =
  "tap inline-flex items-center gap-2 rounded-full border border-line bg-surface px-4 text-ink hover:bg-sky";

export function KuralActions({ kural, english }: { kural: Kural; english: Meaning | undefined }) {
  const { t, lang } = useT();
  const shown = useShownMeaning(kural.n, english);
  const quote = shown
    ? { ...shown, note: isAiMeaning(shown) ? t("meaning.aiLabel") : undefined }
    : undefined;
  const favourites = useFavourites();
  const saved = favourites.includes(kural.n);
  const [fallbackText, setFallbackText] = useState<string | null>(null);

  const onFavourite = () => {
    toggleFavourite(kural.n);
    if (!favouritesStore.isPersisting()) toast(t("fav.notSaved"), lang);
  };

  const onCopy = async () => {
    const text = kuralAsText(kural, quote);
    if (await copyText(text)) toast(t("actions.copied"), lang);
    else setFallbackText(text);
  };

  const onShare = async () => {
    const url = `${SITE_URL}/kural/${kural.n}`;
    const result = await shareLink({
      title: `திருக்குறள் ${kural.n}`,
      text: `${kural.l1}\n${kural.l2}`,
      url,
    });
    if (result === "copied") toast(t("actions.linkCopied"), lang);
    if (result === "failed") setFallbackText(url);
  };

  return (
    <div className="no-print">
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={onFavourite}
          aria-pressed={saved}
          className={`${BUTTON} ${saved ? "bg-blush" : ""}`}
        >
          <Icon name={saved ? "heart-filled" : "heart"} />
          {saved ? t("actions.unfavourite") : t("actions.favourite")}
        </button>
        <button type="button" onClick={onCopy} className={BUTTON}>
          <Icon name="copy" />
          {t("actions.copy")}
        </button>
        <button type="button" onClick={onShare} className={BUTTON}>
          <Icon name="share" />
          {t("actions.share")}
        </button>
        <ShareImageButton
          kural={kural}
          quote={quote}
          className={BUTTON}
          onFail={(text) => setFallbackText(text)}
        />
      </div>
      {fallbackText ? (
        <label className="mt-3 block">
          <span className="mb-1 block text-ink-muted">{t("actions.copyFallback")}</span>
          <textarea
            readOnly
            value={fallbackText}
            rows={4}
            onFocus={(e) => e.currentTarget.select()}
            className="w-full rounded-lg border border-line bg-bg p-2"
          />
        </label>
      ) : null}
    </div>
  );
}

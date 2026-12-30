"use client";

import type { Kural } from "@/lib/data/schema";
import { useT } from "@/lib/i18n/use-t";
import { kuralAsText, type Quote } from "@/lib/share/clipboard";
import { renderKuralCard } from "@/lib/share/card";
import { Icon } from "@/components/ui/Icon";

/** "Save as image": a client-side canvas card; on any failure the caller offers copyable text instead. */
export function ShareImageButton({
  kural,
  quote,
  className,
  onFail,
}: {
  kural: Kural;
  quote: Quote | undefined;
  className: string;
  onFail: (text: string) => void;
}) {
  const { t } = useT();
  const onClick = async () => {
    try {
      const blob = await renderKuralCard(kural, quote);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `kural-${kural.n}.png`;
      a.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 4000);
    } catch {
      onFail(kuralAsText(kural, quote));
    }
  };
  return (
    <button type="button" onClick={onClick} className={className}>
      <Icon name="image" />
      {t("actions.saveImage")}
    </button>
  );
}

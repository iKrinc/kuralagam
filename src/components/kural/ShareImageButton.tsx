"use client";

import type { Kural } from "@/lib/data/schema";
import { useT } from "@/lib/i18n/use-t";
import { kuralAsText } from "@/lib/share/clipboard";
import { renderKuralCard } from "@/lib/share/card";
import { Icon } from "@/components/ui/Icon";

/** "Save as image": a client-side canvas card; on any failure the caller offers copyable text instead. */
export function ShareImageButton({
  kural,
  meaning,
  className,
  onFail,
}: {
  kural: Kural;
  meaning: string | undefined;
  className: string;
  onFail: (text: string) => void;
}) {
  const { t } = useT();
  const onClick = async () => {
    try {
      const blob = await renderKuralCard(kural, meaning);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `kural-${kural.n}.png`;
      a.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 4000);
    } catch {
      onFail(kuralAsText(kural, meaning));
    }
  };
  return (
    <button type="button" onClick={onClick} className={className}>
      <Icon name="image" />
      {t("actions.saveImage")}
    </button>
  );
}

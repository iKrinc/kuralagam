"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { audio } from "@/lib/audio/controller";
import { useT } from "@/lib/i18n/use-t";
import { getLanguage } from "@/lib/languages";
import { usePrefs } from "@/lib/storage/prefs";
import { toast } from "@/components/ui/Toaster";

/** Global audio side effects: polite toasts for failures, and stop on navigation or language change. */
export function AudioNotices() {
  const { t, lang } = useT();
  const pathname = usePathname();
  const { langs } = usePrefs();

  useEffect(
    () =>
      audio.onNotice((n) => {
        const name = getLanguage(n.lang)?.nativeName ?? n.lang;
        toast(
          n.kind === "unavailable"
            ? t("audio.unavailable", { language: name })
            : t("audio.tapAgain"),
          lang,
        );
      }),
    [t, lang],
  );

  const langKey = langs.join(",");
  useEffect(() => {
    audio.stop();
  }, [pathname, langKey]);

  return null;
}

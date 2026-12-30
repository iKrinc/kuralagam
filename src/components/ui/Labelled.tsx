"use client";

import type { ComponentPropsWithoutRef } from "react";
import type { MessageKey } from "@/lib/i18n/strings";
import { useT } from "@/lib/i18n/use-t";

/** <nav> and <aside> landmarks named in the reader's interface language, for server components. */
export function LabelledNav({ k, ...props }: { k: MessageKey } & ComponentPropsWithoutRef<"nav">) {
  const { t } = useT();
  return <nav aria-label={t(k)} {...props} />;
}

export function LabelledAside({
  k,
  ...props
}: { k: MessageKey } & ComponentPropsWithoutRef<"aside">) {
  const { t } = useT();
  return <aside aria-label={t(k)} {...props} />;
}

"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { KURAL_COUNT } from "@/lib/data/constants";
import { useT } from "@/lib/i18n/use-t";
import { useLastRead } from "@/lib/storage/library";
import { Icon } from "./Icon";

const BTN =
  "tap inline-flex items-center gap-2 rounded-full border border-line bg-surface px-5 font-semibold text-ink no-underline hover:bg-sky";

export function HomeActions() {
  const { t } = useT();
  const router = useRouter();
  const last = useLastRead();
  return (
    <div className="flex flex-wrap gap-3">
      <button
        type="button"
        className={BTN}
        onClick={() => router.push(`/kural/${1 + Math.floor(Math.random() * KURAL_COUNT)}`)}
      >
        <Icon name="shuffle" />
        {t("home.random")}
      </button>
      {last ? (
        <Link href={`/kural/${last.n}`} className={`${BTN} bg-periwinkle/60`}>
          {t("home.continue", { n: last.n })}
        </Link>
      ) : null}
    </div>
  );
}

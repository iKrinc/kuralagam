"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useT } from "@/lib/i18n/use-t";
import { PRIMARY_NAV, SECONDARY_NAV, isActive } from "./nav-items";
import { SettingsMenu } from "./SettingsMenu";
import { Wordmark } from "./Wordmark";

export function SiteHeader() {
  const pathname = usePathname();
  const { t } = useT();
  const links = [...PRIMARY_NAV.slice(1), SECONDARY_NAV[0]!, SECONDARY_NAV[1]!];
  return (
    <header className="no-print sticky top-0 z-30 border-b border-line bg-bg/90 pt-[env(safe-area-inset-top)] backdrop-blur supports-[backdrop-filter]:bg-bg/75">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-2 sm:px-6 lg:px-8">
        <Wordmark />
        <nav aria-label={t("nav.primary")} className="hidden md:block">
          <ul className="flex items-center gap-1">
            {links.map((item) => {
              const active = isActive(pathname, item.href);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={`tap inline-flex items-center rounded-full px-4 text-ink no-underline transition-colors hover:bg-sky ${active ? "bg-periwinkle/70 font-semibold" : ""}`}
                  >
                    {t(item.label)}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
        <SettingsMenu />
      </div>
    </header>
  );
}

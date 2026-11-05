"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useT } from "@/lib/i18n/use-t";
import { Icon } from "./Icon";
import { PRIMARY_NAV, SECONDARY_NAV, isActive, type NavItem } from "./nav-items";

const ITEMS: NavItem[] = [...PRIMARY_NAV, { href: "/more", label: "nav.more", icon: "more" }];

/** Phone-only bottom navigation (CLAUDE.md §9.3): Home, Browse, Search, Study, More. */
export function BottomNav() {
  const pathname = usePathname();
  const { t } = useT();
  const moreActive =
    isActive(pathname, "/more") || SECONDARY_NAV.some((i) => isActive(pathname, i.href));
  return (
    <nav
      aria-label={t("nav.primary")}
      className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
    >
      <ul className="mx-auto grid max-w-md grid-cols-5">
        {ITEMS.map((item) => {
          const active = item.href === "/more" ? moreActive : isActive(pathname, item.href);
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`flex min-h-14 flex-col items-center justify-center gap-0.5 text-xs no-underline ${active ? "font-semibold text-ink" : "text-ink-muted"}`}
              >
                <span className={`rounded-full px-3 py-0.5 ${active ? "bg-periwinkle/80" : ""}`}>
                  <Icon name={item.icon} />
                </span>
                {t(item.label)}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

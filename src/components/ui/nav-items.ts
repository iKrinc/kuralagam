import type { MessageKey } from "@/lib/i18n/strings";

export type NavItem = { href: string; label: MessageKey; icon: IconName };
export type IconName = "home" | "browse" | "search" | "study" | "more" | "heart" | "info";

export const PRIMARY_NAV: NavItem[] = [
  { href: "/", label: "nav.home", icon: "home" },
  { href: "/browse", label: "nav.browse", icon: "browse" },
  { href: "/search", label: "nav.search", icon: "search" },
  { href: "/study", label: "nav.study", icon: "study" },
];

export const SECONDARY_NAV: NavItem[] = [
  { href: "/favourites", label: "nav.favourites", icon: "heart" },
  { href: "/about", label: "nav.about", icon: "info" },
  { href: "/privacy", label: "nav.privacy", icon: "info" },
];

export function isActive(pathname: string, href: string): boolean {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}

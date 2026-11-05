import type { Metadata } from "next";
import Link from "next/link";
import { OfflinePacks } from "@/components/language/OfflinePacks";
import { Msg } from "@/lib/i18n/use-t";

export const metadata: Metadata = { title: "More", robots: { index: false } };

const LINKS = [
  { href: "/favourites", k: "nav.favourites" },
  { href: "/quiz", k: "quiz.title" },
  { href: "/about", k: "nav.about" },
  { href: "/privacy", k: "nav.privacy" },
] as const;

export default function MorePage() {
  return (
    <div className="mx-auto grid max-w-xl gap-4">
      <h1 className="font-semibold" style={{ fontSize: "var(--step-3)" }}>
        <Msg k="more.title" />
      </h1>
      <ul className="grid gap-2">
        {LINKS.map((l) => (
          <li key={l.href}>
            <Link
              href={l.href}
              className="tap card flex items-center rounded-[var(--radius-card)] border border-line bg-surface px-5 py-3 font-semibold text-ink no-underline hover:bg-sky"
            >
              <Msg k={l.k} />
            </Link>
          </li>
        ))}
      </ul>
      <OfflinePacks />
    </div>
  );
}

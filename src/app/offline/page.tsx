import type { Metadata } from "next";
import Link from "next/link";
import { Msg } from "@/lib/i18n/use-t";

export const metadata: Metadata = { title: "Offline", robots: { index: false } };

/** Served by the service worker for routes that are not cached yet. */
export default function OfflinePage() {
  return (
    <div className="mx-auto grid max-w-xl gap-4 py-8">
      <h1 className="font-semibold" style={{ fontSize: "var(--step-3)" }}>
        <Msg k="offline.title" />
      </h1>
      <p>
        <Msg k="offline.body" />
      </p>
      <p className="flex flex-wrap gap-4">
        <Link href="/">
          <Msg k="nav.home" />
        </Link>
        <Link href="/favourites">
          <Msg k="nav.favourites" />
        </Link>
      </p>
    </div>
  );
}

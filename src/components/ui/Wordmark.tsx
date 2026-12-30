"use client";

import Link from "next/link";
import { useT } from "@/lib/i18n/use-t";

/** Original mark: a palm leaf with its two binding holes, in the pastel gradient. */
export function LeafMark({ className = "size-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="leaf-g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#cbf0f8" />
          <stop offset="0.5" stopColor="#aecbfa" />
          <stop offset="1" stopColor="#d7aefb" />
        </linearGradient>
      </defs>
      <rect x="2" y="9" width="28" height="14" rx="7" fill="url(#leaf-g)" />
      <path
        d="M7 14.5h18M7 17.5h12"
        stroke="#2b3045"
        strokeWidth="1.4"
        strokeLinecap="round"
        opacity="0.75"
      />
      <circle cx="10" cy="12" r="1" fill="#2b3045" opacity="0.5" />
      <circle cx="22" cy="12" r="1" fill="#2b3045" opacity="0.5" />
    </svg>
  );
}

export function Wordmark() {
  const { t, lang } = useT();
  return (
    <Link href="/" className="tap inline-flex items-center gap-2 rounded-full no-underline">
      <LeafMark />
      <span className="chip rounded-full bg-gradient-to-r from-sky via-periwinkle to-lavender px-3 py-1 text-ink">
        <span lang="ta" className="font-semibold">
          குறளகம்
        </span>
        <span aria-hidden="true" className="px-1.5 text-ink-muted">
          ·
        </span>
        <span className="font-semibold">Kuralagam</span>
      </span>
      <span lang={lang} className="sr-only">
        , {t("nav.home")}
      </span>
    </Link>
  );
}

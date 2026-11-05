"use client";

import Link from "next/link";
import "./globals.css";

/** Last-resort boundary when the root layout itself fails. Plain English, no stack trace. */
export default function GlobalError({ reset }: { error: Error; reset: () => void }) {
  return (
    <html lang="en" data-theme="light">
      <body className="grid min-h-dvh place-items-center p-6">
        <main className="grid max-w-md gap-4">
          <h1 className="text-2xl font-semibold">Something went wrong</h1>
          <p>Kuralagam hit an unexpected problem. Your favourites and settings are safe.</p>
          <div className="flex gap-3">
            <button
              type="button"
              onClick={reset}
              className="tap rounded-full bg-periwinkle px-5 font-semibold text-ink"
            >
              Try again
            </button>
            <Link
              href="/"
              className="tap inline-flex items-center rounded-full border border-line px-5 text-ink no-underline"
            >
              Go home
            </Link>
          </div>
        </main>
      </body>
    </html>
  );
}

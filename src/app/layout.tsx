import "@fontsource-variable/noto-serif-tamil/wght.css";
import "@fontsource-variable/noto-sans-tamil/wght.css";
import "@fontsource-variable/atkinson-hyperlegible-next/wght.css";
// Other Indic scripts: unicode-range subsets, so each downloads only when that script is on screen.
import "@fontsource-variable/noto-sans-devanagari/wght.css";
import "@fontsource-variable/noto-sans-telugu/wght.css";
import "@fontsource-variable/noto-sans-kannada/wght.css";
import "@fontsource-variable/noto-sans-malayalam/wght.css";
import "./globals.css";
import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { BottomNav } from "@/components/ui/BottomNav";
import { SiteFooter } from "@/components/ui/SiteFooter";
import { SiteHeader } from "@/components/ui/SiteHeader";
import { SkipLink } from "@/components/ui/SkipLink";
import { Toaster } from "@/components/ui/Toaster";
import { OfflineBanner } from "@/components/ui/OfflineBanner";
import { RouteAnnouncer } from "@/components/ui/RouteAnnouncer";
import { AudioNotices } from "@/components/audio/AudioNotices";
import { KeyboardShortcuts } from "@/components/ui/KeyboardShortcuts";
import { ServiceWorker } from "@/components/ui/ServiceWorker";
import { SITE_URL } from "@/lib/site";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Kuralagam · குறளகம் — the Thirukkural for everyone",
    template: "%s · Kuralagam",
  },
  description:
    "Read, hear and learn the Thirukkural: all 1,330 couplets in Tamil with plain meanings in many languages. Free, open, no login, no tracking.",
  applicationName: "Kuralagam",
  manifest: "/manifest.webmanifest",
  icons: {
    icon: [
      { url: "/favicon.svg", type: "image/svg+xml" },
      { url: "/icons/icon-192.png", sizes: "192x192" },
    ],
    apple: "/icons/apple-touch-icon.png",
  },
  openGraph: { type: "website", siteName: "Kuralagam", locale: "en_IN", images: ["/og.png"] },
  twitter: { card: "summary_large_image" },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: "#fbfcff",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" data-theme="light" suppressHydrationWarning>
      <head>
        {/* Applies the saved theme before paint; external so the CSP needs no inline hash. It must be
            synchronous (a tiny cached file) or users of sepia/dusk would see a light flash. */}
        {/* eslint-disable-next-line @next/next/no-sync-scripts -- intentional blocking theme bootstrap, see above */}
        <script src="/theme-init.js" />
      </head>
      <body className="flex min-h-dvh flex-col">
        <SkipLink />
        <SiteHeader />
        <OfflineBanner />
        <main
          id="main"
          tabIndex={-1}
          className="mx-auto w-full max-w-7xl flex-1 px-4 pb-28 pt-4 outline-none sm:px-6 md:pb-12 lg:px-8"
        >
          {children}
        </main>
        <SiteFooter />
        <BottomNav />
        <Toaster />
        <RouteAnnouncer />
        <AudioNotices />
        <KeyboardShortcuts />
        <ServiceWorker />
      </body>
    </html>
  );
}

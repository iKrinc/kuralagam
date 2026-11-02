import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "Kuralagam · குறளகம்",
  description: "The Thirukkural for everyone — read it, hear it, learn it.",
};

export const viewport: Viewport = {
  themeColor: "#fbfcff",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}

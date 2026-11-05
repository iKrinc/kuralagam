import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy",
  description:
    "Kuralagam has no accounts, no cookies and no tracking. Your favourites and progress stay on your device.",
  alternates: { canonical: "/privacy" },
};

export default function PrivacyPage() {
  return (
    <article className="mx-auto grid max-w-3xl gap-4 leading-relaxed">
      <h1 className="font-semibold" style={{ fontSize: "var(--step-3)" }}>
        Privacy
      </h1>
      <ul className="grid list-disc gap-2 ps-6">
        <li>No accounts, no cookies, no tracking and no analytics.</li>
        <li>
          No requests to other websites: fonts, scripts and data are all served from this site.
        </li>
        <li>
          Your favourites, settings and study progress are stored only in this browser (local
          storage) and never leave your device. Clearing your browser&rsquo;s site data removes
          them.
        </li>
        <li>
          Read-aloud audio is produced on your device by your browser&rsquo;s speech engine. No text
          or audio is sent to any server by Kuralagam.
        </li>
        <li>
          &ldquo;Report an issue&rdquo; links open GitHub in a new tab; only what you choose to
          submit there is shared, under GitHub&rsquo;s own privacy policy.
        </li>
      </ul>
    </article>
  );
}

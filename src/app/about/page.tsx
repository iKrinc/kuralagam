import type { Metadata } from "next";
import { getSources } from "@/lib/data/server";
import { getLanguage } from "@/lib/languages";
import { REPO_URL } from "@/lib/site";

export const metadata: Metadata = {
  title: "About and sources",
  description:
    "Where Kuralagam's Tamil text and meanings come from, how AI-written meanings are labelled, and how to report errors.",
  alternates: { canonical: "/about" },
};

// Long-form page content: English only for now (logged in DECISIONS.md); UI chrome is translated.
export default function AboutPage() {
  const sources = getSources();
  return (
    <article className="mx-auto grid max-w-3xl gap-5 leading-relaxed">
      <h1 className="font-semibold" style={{ fontSize: "var(--step-3)" }}>
        About Kuralagam
      </h1>
      <p>
        <span lang="ta">குறளகம்</span> (Kuralagam, &ldquo;the home of the Kural&rdquo;) is a free,
        open web app for reading, hearing and learning the Thirukkural (
        <span lang="ta">திருக்குறள்</span>), the 1,330 couplets of Thiruvalluvar. There is no login,
        no advertising and no tracking.
      </p>

      <h2 className="mt-4 font-semibold" style={{ fontSize: "var(--step-2)" }}>
        The Tamil text
      </h2>
      <p>
        The text is in the public domain. It is rebuilt from three sources — the tk120404 dataset,
        Project Madurai&rsquo;s e-text and Tamil Wikisource&rsquo;s proofread edition — by majority
        vote, letter by letter. The first two share some history, so Wikisource, the fully
        independent one, breaks ties. Every place where they differ is published with the readings
        of all three. The text is never edited by hand or by AI.
      </p>

      <h2 className="mt-4 font-semibold" style={{ fontSize: "var(--step-2)" }}>
        The meanings, and how AI is labelled
      </h2>
      <p>
        The <strong>Kuralagam Plain Meaning</strong> is a short, modern meaning written for this
        project with Claude, an AI model, grounded in the Tamil text and following the classical
        (Parimelazhagar) reading where interpretations differ. Translations into other languages are
        machine translations of it. Every meaning shows its source and a &ldquo;Written with
        AI&rdquo; label, and experimental languages carry an extra warning. Modern copyrighted
        commentaries are not used.
      </p>
      {/* Scrolls sideways on narrow screens, so the keyboard must be able to reach it. */}
      <div
        className="overflow-x-auto"
        role="region"
        aria-labelledby="meaning-sources"
        // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
        tabIndex={0}
      >
        <table className="w-full border-collapse text-start" style={{ fontSize: "var(--step--1)" }}>
          <caption id="meaning-sources" className="mb-2 text-start font-semibold">
            Meaning sources
          </caption>
          <thead>
            <tr className="border-b border-line">
              <th scope="col" className="py-2 pe-3 text-start">
                Work
              </th>
              <th scope="col" className="py-2 pe-3 text-start">
                Language
              </th>
              <th scope="col" className="py-2 pe-3 text-start">
                Method
              </th>
              <th scope="col" className="py-2 pe-3 text-start">
                Quality
              </th>
              <th scope="col" className="py-2 text-start">
                License
              </th>
            </tr>
          </thead>
          <tbody>
            {sources.map((s) => (
              <tr key={s.id} className="border-b border-line">
                <td className="py-2 pe-3">{s.work}</td>
                <td className="py-2 pe-3">{getLanguage(s.lang)?.englishName ?? s.lang}</td>
                <td className="py-2 pe-3">
                  {s.method === "human"
                    ? "Human"
                    : s.method === "ai-reviewed"
                      ? "AI, human-reviewed"
                      : "AI (Claude)"}
                </td>
                <td className="py-2 pe-3">{s.quality}</td>
                <td className="py-2">{s.license}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h2 id="audio" className="mt-4 font-semibold" style={{ fontSize: "var(--step-2)" }}>
        Hearing the kurals
      </h2>
      <p>
        Read-aloud uses the voices already on your device, so nothing is sent to a server. Some
        browsers also offer online voices, which send the text being read to the browser&rsquo;s
        maker; those are used only if you allow them in the menu. The listen buttons for a language
        appear only when there is a voice that can speak it; when it has none, the buttons stay
        hidden rather than mispronounce the text. If the buttons are missing for Tamil:
      </p>
      <ul className="list-disc ps-6">
        <li>
          Android: install Tamil in Settings → Text-to-speech output (Google speech services).
        </li>
        <li>
          Windows: add Tamil under Settings → Time &amp; language → Speech, or open Edge and allow
          online voices in the Kuralagam menu.
        </li>
        <li>iPhone and Mac: Settings → Accessibility → Spoken Content → Voices.</li>
      </ul>
      <p>
        Recordings by a human reader (LibriVox, public domain) are added kural by kural, once each
        clip has been listened to and checked.
      </p>

      <h2 className="mt-4 font-semibold" style={{ fontSize: "var(--step-2)" }}>
        Report an error
      </h2>
      <p>
        Every meaning has a &ldquo;Report an issue&rdquo; link that opens a prefilled issue on{" "}
        <a href={REPO_URL} rel="noopener noreferrer" target="_blank">
          the project&rsquo;s GitHub repository
        </a>
        . No account on this site is needed to read anything.
      </p>

      <h2 className="mt-4 font-semibold" style={{ fontSize: "var(--step-2)" }}>
        Licenses
      </h2>
      <p>
        Code: MIT. Meanings and translations written for Kuralagam: CC BY 4.0. Kural text: public
        domain. Fonts: Noto and Atkinson Hyperlegible Next, SIL Open Font License.
      </p>
    </article>
  );
}

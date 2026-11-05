import Link from "next/link";
import { Msg } from "@/lib/i18n/use-t";

export function SiteFooter() {
  return (
    <footer
      className="mb-20 border-t border-line px-4 py-6 text-center text-ink-muted md:mb-0"
      style={{ fontSize: "var(--step--1)" }}
    >
      <p>
        <Msg k="footer.noTracking" />{" "}
        <Link href="/privacy">
          <Msg k="nav.privacy" />
        </Link>{" "}
        ·{" "}
        <Link href="/about">
          <Msg k="nav.about" />
        </Link>
      </p>
      <p className="mt-1">
        <Msg k="footer.license" />
      </p>
    </footer>
  );
}

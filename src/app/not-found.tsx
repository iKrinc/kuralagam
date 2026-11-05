import Link from "next/link";
import { JumpToKural } from "@/components/ui/JumpToKural";
import { Msg } from "@/lib/i18n/use-t";

export default function NotFound() {
  return (
    <div className="mx-auto grid max-w-xl gap-5 py-8">
      <h1 className="font-semibold" style={{ fontSize: "var(--step-3)" }}>
        <Msg k="notFound.title" />
      </h1>
      <p>
        <Msg k="notFound.body" />
      </p>
      <JumpToKural />
      <p className="flex flex-wrap gap-4">
        <Link href="/">
          <Msg k="error.home" />
        </Link>
        <Link href="/browse">
          <Msg k="nav.browse" />
        </Link>
        <Link href="/search">
          <Msg k="nav.search" />
        </Link>
      </p>
    </div>
  );
}

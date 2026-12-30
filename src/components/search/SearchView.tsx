"use client";

import Link from "next/link";
import { useDeferredValue, useEffect, useState, useSyncExternalStore } from "react";
import { useT } from "@/lib/i18n/use-t";
import { asKuralNumber, cleanQuery, loadSearchIndex, search, type Hit } from "@/lib/search/client";
import { LoadFailed } from "@/components/ui/LoadFailed";
import { SearchForm } from "./SearchForm";

const noop = () => () => undefined;
const onClient = () => true;
const onServer = () => false;

function Highlighted({ text, terms }: { text: string; terms: string[] }) {
  return (
    <>
      {text.split(" ").map((w, i) => {
        const hit = terms.some((t) => w.normalize("NFC").toLowerCase().startsWith(t));
        return (
          <span key={i}>
            {i > 0 ? " " : null}
            {hit ? <mark className="rounded bg-lavender/80 px-0.5 text-ink">{w}</mark> : w}
          </span>
        );
      })}
    </>
  );
}

export function SearchView() {
  const { t } = useT();
  const initial = useSyncExternalStore(
    noop,
    () => new URLSearchParams(window.location.search).get("q") ?? "",
    () => "",
  );
  const hydrated = useSyncExternalStore(noop, onClient, onServer);
  const [query, setQuery] = useState<string | null>(null);
  const q = cleanQuery(query ?? initial);
  const deferred = useDeferredValue(q);
  // Results are keyed by the query they answer; anything else is "loading" (no setState in effect bodies).
  const [result, setResult] = useState<{ q: string; hits: Hit[]; failed: boolean } | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    // Warm the index; a failure is reported (and retried) when a search needs it.
    loadSearchIndex().catch(() => undefined);
  }, []);

  useEffect(() => {
    if (!deferred) return;
    let live = true;
    search(deferred)
      .then((h) => live && setResult({ q: deferred, hits: h, failed: false }))
      .catch(() => live && setResult({ q: deferred, hits: [], failed: true }));
    return () => {
      live = false;
    };
  }, [deferred, attempt]);

  // Keep the address shareable, but only once the reader types: ?q= must survive the first render.
  useEffect(() => {
    if (query === null) return;
    const url = new URL(window.location.href);
    if (deferred) url.searchParams.set("q", deferred);
    else url.searchParams.delete("q");
    window.history.replaceState(null, "", url);
  }, [query, deferred]);

  const current = result && result.q === deferred ? result : null;
  const hits = deferred && current ? current.hits : [];
  const failed = !!deferred && !!current?.failed;
  const retry = () => {
    setResult(null);
    setAttempt((n) => n + 1);
  };

  const direct = asKuralNumber(q);
  return (
    <div className="grid gap-6">
      <h1 className="font-semibold" style={{ fontSize: "var(--step-3)" }}>
        {t("search.title")}
      </h1>
      {/* Remounted once, to take ?q= from the URL; never while the reader is typing. */}
      <SearchForm
        key={hydrated ? "client" : "server"}
        defaultValue={initial}
        focusOnLoad
        onInput={setQuery}
      />
      {direct ? (
        <Link
          href={`/kural/${direct}`}
          className="tap inline-flex w-fit items-center rounded-full bg-periwinkle px-5 font-semibold text-ink no-underline"
        >
          {t("search.goTo", { n: direct })}
        </Link>
      ) : null}
      <p role="status" className="text-ink-muted">
        {!q
          ? t("search.empty")
          : failed
            ? ""
            : !current
              ? t("search.loading")
              : hits.length
                ? t("search.results", { count: hits.length })
                : direct
                  ? ""
                  : t("search.noResults", { query: q })}
      </p>
      {failed ? <LoadFailed onRetry={retry} /> : null}
      <ol className="grid gap-3">
        {hits.map(({ kural, terms }) => (
          <li key={kural.n}>
            <Link
              href={`/kural/${kural.n}`}
              className="card block rounded-[var(--radius-card)] border border-line bg-surface p-4 text-ink no-underline hover:border-ring"
            >
              <span className="mb-1 block text-ink-muted tabular-nums">
                {t("kural.label", { n: kural.n })}
              </span>
              <span lang="ta" className="block font-poem" style={{ fontSize: "var(--step-1)" }}>
                <Highlighted text={kural.l1} terms={terms} />
                <br />
                <Highlighted text={kural.l2} terms={terms} />
              </span>
              <span lang="ta-Latn" className="mt-1 block text-ink-muted italic">
                <Highlighted text={`${kural.tr1} ${kural.tr2}`} terms={terms} />
              </span>
            </Link>
          </li>
        ))}
      </ol>
    </div>
  );
}

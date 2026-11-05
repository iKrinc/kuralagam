"use client";

import Link from "next/link";
import { useDeferredValue, useEffect, useState, useSyncExternalStore } from "react";
import { useT } from "@/lib/i18n/use-t";
import { asKuralNumber, cleanQuery, loadSearchIndex, search, type Hit } from "@/lib/search/client";
import { SearchForm } from "./SearchForm";

const noop = () => () => undefined;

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

type Status = "idle" | "loading" | "ready" | "failed";

export function SearchView() {
  const { t } = useT();
  const initial = useSyncExternalStore(
    noop,
    () => new URLSearchParams(window.location.search).get("q") ?? "",
    () => "",
  );
  const [query, setQuery] = useState<string | null>(null);
  const q = cleanQuery(query ?? initial);
  const deferred = useDeferredValue(q);
  // Results are keyed by the query they answer; anything else is "loading" (no setState in effect bodies).
  const [result, setResult] = useState<{ q: string; hits: Hit[]; failed: boolean } | null>(null);
  const [indexFailed, setIndexFailed] = useState(false);

  useEffect(() => {
    loadSearchIndex().catch(() => setIndexFailed(true));
  }, []);

  useEffect(() => {
    const url = new URL(window.location.href);
    if (deferred) url.searchParams.set("q", deferred);
    else url.searchParams.delete("q");
    window.history.replaceState(null, "", url);
    if (!deferred) return;
    let live = true;
    search(deferred)
      .then((h) => live && setResult({ q: deferred, hits: h, failed: false }))
      .catch(() => live && setResult({ q: deferred, hits: [], failed: true }));
    return () => {
      live = false;
    };
  }, [deferred]);

  const current = result && result.q === deferred ? result : null;
  const hits = deferred && current ? current.hits : [];
  const status: Status =
    indexFailed || current?.failed ? "failed" : !deferred ? "idle" : current ? "ready" : "loading";

  const direct = asKuralNumber(q);
  return (
    <div className="grid gap-6">
      <h1 className="font-semibold" style={{ fontSize: "var(--step-3)" }}>
        {t("search.title")}
      </h1>
      <SearchForm key={initial} defaultValue={initial} focusOnLoad onInput={setQuery} />
      {direct ? (
        <Link
          href={`/kural/${direct}`}
          className="tap inline-flex w-fit items-center rounded-full bg-periwinkle px-5 font-semibold text-ink no-underline"
        >
          {t("search.goTo", { n: direct })}
        </Link>
      ) : null}
      <p role="status" className="text-ink-muted">
        {status === "failed"
          ? t("search.failed")
          : status === "loading"
            ? t("search.loading")
            : !q
              ? t("search.empty")
              : hits.length
                ? t("search.results", { count: hits.length })
                : direct
                  ? ""
                  : t("search.noResults", { query: q })}
      </p>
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

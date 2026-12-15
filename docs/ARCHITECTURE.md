# Architecture

Kuralagam is a **static site**: Next.js (App Router) with `output: "export"`. There is no server, API, database or account system. Everything a visitor needs is static HTML, CSS, JS and JSON, served from a CDN.

## Build pipeline (`pnpm build`)

1. **`scripts/validate-data.ts`** — validates `data/canonical/` (Tamil text + structure) and every meaning file against CLAUDE.md §6.1/§6.6, and checks `data/CHECKSUMS.txt` against `docs/DECISIONS.md`. `--rebuild` regenerates the canonical text from `data/raw/` (three sources, majority vote; see DECISIONS.md).
2. **`scripts/build-data.ts`** — emits `public/data/`: `structure.json`, `ta/<chapter>.json`, `meaning/<lang>/<chapter>.json`, `meaning/index.json`, `sources.json` and a prebuilt MiniSearch `search-index.json`. Fails if a shard exceeds 60 KB gzip.
3. **`next build`** — pre-renders 1,330 kural pages and 133 chapter pages with the Tamil text, transliteration and English meaning in the HTML (works without JavaScript).
4. **`scripts/postbuild.ts`** — per-page CSP `<meta>` with inline-script hashes, JSON-LD injection, flattened route-segment payloads for static hosting, and the service worker (`out/sw.js`) from `scripts/sw.template.js`.

## Source layout

```
src/app/                 routes (/, /kural/[n], /chapter/[n], /browse, /search, /study, /quiz, /favourites, /about, /privacy, /more, /offline, not-found, error)
src/components/kural/    KuralLeaf (compound), KuralPoem, PoemWords, MeaningPanel/Block, SourceBadge, KuralPager, KuralActions
src/components/audio/    AudioSlot (capability gate), AudioControls, MeaningAudioButton, AudioNotices
src/components/language/ LanguagePicker, OfflinePacks
src/components/ui/       header, bottom nav, Sheet (native <dialog>), toasts, shortcuts, service-worker registration
src/lib/data/            constants (no Zod), schema (build-time, full Zod), runtime-schemas (Zod Mini), server/client loaders
src/lib/audio/           voices (discovery + strict matching), controller (single global), jobs, text chunking, TTL cache
src/lib/storage/         persistent store over localStorage (try/catch, Zod-parsed, size-capped, in-memory fallback)
src/lib/i18n/            UI strings (en, ta) with English fallback
```

## State

React state plus small external stores read with `useSyncExternalStore` (preferences, favourites, progress, audio capability, playback). No global state library. Server snapshots are fixed defaults, so pre-rendered HTML is stable and the saved state applies after hydration.

## Data loading

Server components read `data/` at build time. In the browser, meanings for another language are fetched per chapter (`/data/meaning/<lang>/<ch>.json`) with three retries and backoff, parsed with Zod Mini, memoised, and the next chapter is prefetched. The service worker serves `/data/*` stale-while-revalidate, so visited chapters and downloaded language packs work offline.

## Fallbacks

Every failure path in CLAUDE.md §11 has a behaviour: missing meaning → English with a note; load failure → English plus "Retry"; no voice → no audio UI; storage blocked → in-memory; no clipboard → select-and-copy field; no Web Share → copy link; canvas failure → copy text; offline → banner and cached pages; invalid route → not-found with a jump-to-number form; render error → boundary with "Try again".

## Bundle

First-load JS on a kural page is ~176 KB gzip: ~129 KB is the Next.js/React runtime baseline and ~46 KB is app code (no UI library; native `<dialog>`; Zod Mini on the client). See DECISIONS.md for the §6.5 budget note.

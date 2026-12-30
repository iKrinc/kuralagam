# Kuralagam · குறளகம்

_The Thirukkural for everyone — read it, hear it, learn it._ · _எல்லோருக்குமான திருக்குறள்._

**Live: https://kuralagam.vercel.app**

A free, open web app (installable PWA) for reading, hearing and learning the **Thirukkural** — all 1,330 couplets of Thiruvalluvar in Tamil, with plain meanings in many languages. No login, no ads, no tracking, no cookies.

| Phone                                                                | Desktop                                                            |
| -------------------------------------------------------------------- | ------------------------------------------------------------------ |
| ![Home on a phone](docs/screenshots/home-mobile.png)                 | ![Kural page on desktop](docs/screenshots/kural-desktop.png)       |
| ![Kural page in soft sepia](docs/screenshots/kural-sepia-mobile.png) | ![Chapter in soft dusk](docs/screenshots/chapter-dusk-desktop.png) |

## Features

- **The Tamil text, verified.** Rebuilt from three sources (tk120404, Project Madurai, Tamil Wikisource) by majority vote, with the independent one, Wikisource, breaking ties; every disagreement is published. Checksummed; CI fails if it changes without a recorded decision.
- **Meanings** — the _Kuralagam Plain Meaning_ (short, modern, original; written with Claude and labelled as AI-written) in **Tamil and English**, and machine translations in **Hindi, Telugu, Malayalam, Kannada, Marathi, Nepali, Bengali, Sanskrit, Gujarati, Punjabi, Assamese, Sinhala, Urdu, Odia, Spanish, French, Arabic, Chinese (Simplified), Portuguese, Japanese, German, Russian, Korean and Indonesian** for all 1,330 kurals, with more languages in progress. Up to three languages side by side. Every meaning shows its source, method and licence, with a one-click "report an issue".
- **G. U. Pope's English verse (1886)** under every kural, in Pope's own lines — a public-domain human translation, checked word by word against three scans of the printed book before it was allowed to ship.
- **Read-aloud on the device** (Web Speech API): whole kural, single word, word by word with highlighting, the meaning, or everything. Controls appear only when the device can actually speak that language.
- **Browse** by book → section → chapter; **search** in Tamil, transliteration, English or by number (works offline); **favourites** with JSON export/import; **study** flashcards and **quiz**; share links, copy, "save as image", print.
- **Offline**: installable PWA; visited pages work offline; download any language for offline reading.
- **Accessible**: WCAG 2.2 AA; keyboard shortcuts (`/` search, `←`/`→` previous/next, `?` help); screen-reader labels; reduced motion, high contrast and forced colours respected; soft light, sepia and dusk themes.

## Local setup

Requires Node 22+ (24 recommended). pnpm is used through Corepack, so no global install is needed.

```bash
corepack pnpm install
corepack pnpm dev          # http://localhost:3000
corepack pnpm build        # validate data → build shards → static export in out/ → post-build (CSP, JSON-LD, service worker)
corepack pnpm start        # serve out/ on http://localhost:4173 with production headers
corepack pnpm test         # unit tests (Vitest)
corepack pnpm test:e2e     # Playwright: Chromium, Firefox, WebKit × 5 viewports + axe
```

Data scripts: `pnpm fetch:sources` (download pinned sources into `data/raw/`), `pnpm validate:data --rebuild` (rebuild and validate the canonical Tamil text), `pnpm build:data` (emit `public/data/`), `pnpm headers` (regenerate `vercel.json` and `public/_headers`).

## Data and licensing

| What                                                        | Licence               |
| ----------------------------------------------------------- | --------------------- |
| Code                                                        | MIT (`LICENSE`)       |
| Kural text                                                  | Public domain         |
| Kuralagam Plain Meaning and translations (`data/meanings/`) | CC BY 4.0             |
| G. U. Pope's 1886 English verse (`data/translations/`)      | Public domain         |
| Fonts (Noto Serif/Sans Tamil, Atkinson Hyperlegible Next)   | SIL Open Font License |

Modern copyrighted commentaries (Mu. Varadarajan, Solomon Pappaiah, M. Karunanidhi) are **not** used or shipped. Full provenance: [`docs/SOURCES.md`](docs/SOURCES.md). Every choice and trade-off: [`docs/DECISIONS.md`](docs/DECISIONS.md).

## Verifying the Tamil recitation

The kural page can play a human Tamil recitation (LibriVox, read by Jothi Tharavant, public domain), but only for kurals a person has listened to and approved. The timings were found automatically and can be wrong, so nothing ships unchecked.

```
pnpm audio:fetch      # download the 133 chapter recordings into data/raw/librivox (git-ignored)
pnpm audio:align      # machine timings → data/audio/ta.timings.json (already committed)
pnpm audio:review     # open http://127.0.0.1:4192 and listen
pnpm audio:apply      # encode only the approved clips → public/audio/
```

On the review page, play each stretch and mark it **OK** only if it is exactly that couplet, start to end. Wrong boundaries can be nudged (±0.5 s, ±2 s) or set at the player position, then re-marked. Chapters marked ⚠ had a low-confidence alignment. Decisions are saved to `data/audio/ta.review.json` (commit it: it is the verification record). Keys: Space play, W play wider, J/K next/previous, O OK, X wrong, A/S and D/F nudge, [ and ] set start/end.

## Contributing

Corrections to meanings and new translations are very welcome — see [`CONTRIBUTING.md`](CONTRIBUTING.md) and [`docs/TRANSLATION-GUIDE.md`](docs/TRANSLATION-GUIDE.md). The Tamil text itself is never edited by hand; report suspected errors with a source.

## Documentation

[Architecture](docs/ARCHITECTURE.md) · [Accessibility](docs/ACCESSIBILITY.md) · [Deploy](docs/DEPLOY.md) · [Security](SECURITY.md) · [Privacy](PRIVACY.md) · [Progress](docs/PROGRESS.md)

## Credits

Thiruvalluvar. The tk120404/thirukkural dataset, Project Madurai and the Tamil Wikisource community for the text witnesses. Google Noto and the Braille Institute (Atkinson Hyperlegible) for the fonts.

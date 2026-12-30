# Progress

Checklist of phases from CLAUDE.md. Continue with the first unchecked item.

## Phase 0 — Foundation and skills

- [x] git init, .gitignore (data/raw/), .editorconfig, LICENSE (MIT), docs skeleton
- [x] Scaffold Next.js (App Router, TS strict, static export), Tailwind, ESLint (jsx-a11y, react/no-danger), Prettier, Vitest, Playwright, pnpm
- [x] Review and install skills (CLAUDE.md §13), record in docs/SKILLS.md
- [x] Commit `chore: scaffold project and tooling`

## Phase 1 — Data

- [x] scripts/fetch-sources.ts (tk120404 pinned; Project Madurai + Tamil Wikisource cross-check)
- [x] scripts/validate-data.ts (§6.1, §6.6) → data/canonical/*, CHECKSUMS.txt, crosscheck.json
- [x] Licensing review (§6.3): modern commentaries and tk120404 meaning fields excluded; PD translations not yet verified, not shipped
- [x] Kuralagam Plain Meaning, English + Tamil, all 1,330 kurals (5% spot-check: EN 63/4/0, TA 65/2/0 ok/minor/wrong)
- [x] scripts/build-data.ts → shards, sources.json, search index (113 KB gz) within budgets
- [x] Validator unit tests incl. failing cases (19 tests)
- [x] Commit `feat(data): validated Tamil base text and plain meanings`

## Phase 2 — Design system and core pages

- [x] Tokens, themes (light/sepia/dusk), fonts per script, brand mark, icons, manifest
- [x] Home, Browse, Chapter, Kural, Search, Favourites, About/Sources/Privacy, not-found, error, offline
- [x] Language registry, picker, side-by-side, badges, fallback chain
- [x] Responsive 320–1440+, bottom nav; web-design-guidelines audit; Playwright + axe at 5 viewports
- [x] Commit `feat(ui,audio): …` (Phases 2 and 3 landed together in 3a1c684)

## Phase 3 — Audio

- [x] §8 complete; unmounted when unavailable
- [x] Mocked speechSynthesis tests (a)–(e)
- [x] Playwright checks of each state (DOM assertions; screenshots in docs/screenshots)
- [x] Commit (with Phase 2, 3a1c684)

## Phase 4 — Languages

- [x] Glossary in TRANSLATION-GUIDE.md
- [x] Tier 1 (ta, en, hi, te, ml, kn) complete
- [x] Tier 2: all ten standard-quality languages complete; the nine experimental ones not started (Phase F)
- [x] Tier 3: ten languages complete; the rest not started (Phase F)
- [x] RTL / CJK / no-voice checks (`tests/e2e/languages.spec.ts`: Urdu, Japanese, Russian; Chromium + WebKit, 2026-12-30)

## Phase 5 — Study, share, offline, SEO

- [x] Study, quiz, progress, favourites export/import, share card, Web Share, print, report-issue link
- [x] Service worker (hand-written, see DECISIONS), per-language offline download, offline page, kill-switch
- [x] Sitemap, robots, canonical, OG, JSON-LD
- [x] Commit `feat: study tools, sharing, offline and SEO`

## Phase 6 — Hardening and release

- [x] Security (§10): CSP hashes, header generator, security CI, Dependabot, SBOM, tests
- [x] AccessLint + web-design-guidelines full audit; keyboard, 200%, offline, slow-3G; Lighthouse CI
- [x] README, CONTRIBUTING, ARCHITECTURE, ACCESSIBILITY, DEPLOY
- [x] Fresh-context review subagent; all 15 findings fixed (DECISIONS.md, 2026-12-30)
- [x] (Optional) pre-recorded Tamil audio: replaced by the human LibriVox recitation (Phase D), which needs a Tamil reader to approve clips
- [x] Commit `chore: security hardening, docs and release readiness` (12ae728)
- [ ] Final report

## v2 — Palm-leaf library (docs/PLAN-v2.md)

- [x] Research: gamification, ancient Tamil land and culture, public data (audio, translations, TTS)
- [x] Phase A: olai theme, sprite sheet, sound engine
- [x] Phase B (part 1): game rules + store (mastery, spaced review, ink, ranks, lamp, tiṇai flowers, achievements), Etch and Mend crafts, Bind, lesson runner, summary, Library with halls and seals
- [x] Phase B (part 1.5, 2026-12-16): trail map (halls as a winding path of bundle stones with stars; Kili the parrot marks the next bundle), daily quests with claimable ink, lesson HUD (Kili reacts, combo flame, hints bought with ink), Catch the falling leaves craft (pausable), star rating with animated reveal
- [x] Phase B (part 2, 2026-12-16): Echo (device Tamil voice word by word, or a verified human clip; never offered without sound, written fallback if the voice fails), First letters (self-reported recall, lamp brightens), Read across (couplet in 5 scripts + meaning in other languages, language seals), Kural-of-the-day ritual (open, hear, etch: +20 ink once a day), library save/load as a file (validated, asks before replacing), Inbam hall arranged by tiṇai mood
- [x] Phase C: couplet in other scripts — Devanagari, Telugu, Kannada, Malayalam, ISO 15919 Latin (Bengali/Gujarati/Gurmukhi/Odia/Sinhala lack ழ ற ன and short e/o; deferred)
- [x] Phase D tooling: LibriVox download, alignment timings for all 1,330 kurals (32 chapters high-confidence, 101 flagged), local listen-and-tick review page, apply step that encodes only approved clips, capability-gated "Hear the recitation" button with credit
- [ ] Phase D listening: a Tamil reader reviews the clips (`pnpm audio:review`); 0 / 1,330 approved so far
- [ ] Echo craft (play the recitation, the player repeats) once enough clips are verified
- [x] Phase E (2026-12-16): G. U. Pope's 1886 English verse for all 1,330 kurals, verified word by word against OCR of three scans of the printed book (95 proposed corrections each reviewed, 10 read by hand), on every kural page in Pope's own lines; open: kural 1301 needs a look at the page image
- [ ] Phase F: more meaning languages (Tier 2, Tier 3)
  - [x] Marathi, Nepali, Bengali, Sanskrit, Gujarati, Punjabi, Assamese, Sinhala, Urdu, Odia: 133/133 chapters, 5% sample checked (2026-12-24)
  - [x] Tier 3: Spanish, French, Arabic, Chinese (Simplified), Portuguese, Japanese, German, Russian, Korean, Indonesian, 133/133 chapters, 5% sample checked (2026-12-30)
  - [ ] Other Tier 3 languages (Italian, Turkish, Persian, Vietnamese, Malay, Thai and the rest)
  - [ ] Experimental Tier 2 (Konkani, Maithili, Meitei, Sindhi, Kashmiri, Dogri, Bodo, Santali, Tulu)
- [x] Phase G: multi-book data model (`data/works/<id>/work.json`, generic groups and verse units, validation and tests); reading pages for another work come with the first one added (2026-12-30)
- [x] e2e + axe coverage for /play and the lesson page (182/182 on Chromium + WebKit)
- [x] Inbam hall arranged by tiṇai mood (done in Phase B part 2)

## Final report — version 1 (2026-12-30)

### What shipped

- **Text:** all 1,330 kurals, rebuilt from three sources by majority vote, checksummed, with every disagreement published.
- **Meanings:** 26 languages complete for every kural. Written for this project: English and Tamil. Machine-translated from them: Hindi, Telugu, Malayalam, Kannada, Marathi, Gujarati, Bengali, Punjabi, Odia, Assamese, Urdu, Nepali, Sinhala, Sanskrit, Spanish, French, Arabic, Chinese (Simplified), Portuguese, Japanese, German, Russian, Korean, Indonesian. All are labelled as AI wherever they appear.
- **Verse:** G. U. Pope's 1886 English translation on every kural page, checked against scans of the printed book.
- **App:** browse, search, kural and chapter pages, up to three languages side by side, read-aloud, favourites, share and image cards, study cards, quiz, offline packs, and the palm-leaf library game. Interface in English and Tamil.
- **Foundations:** static site, no accounts, cookies, tracking or outside requests; strict security headers; unit, browser and accessibility tests; security scans on every push.

### What is partial, and why

- **No native speaker has reviewed the translations.** A 5% sample per language was checked by the same AI model that wrote them.
- **LibriVox recitation:** the clips and the review page are ready, but 0 of 1,330 are approved. A Tamil reader has to listen to them, so the "Hear the recitation" button does not appear yet.
- **Languages not started:** Italian, Turkish, Persian, Vietnamese, Malay, Thai and the other world languages; and the nine experimental Indian ones (Konkani, Maithili, Meitei, Sindhi, Kashmiri, Dogri, Bodo, Santali, Tulu).
- **JavaScript size:** about 189 KB compressed on a kural page against a 130 KB goal. The framework alone is about 129 KB (DECISIONS.md, 2026-11-05).
- **Not tested:** real screen readers and real phones.
- **Kural 1301 of Pope's verse** still needs a look at the page image.
- **A second book:** the data model is ready; reading pages come with the first book added.

### What the owner must do

1. Buy `kuralagam.app` if wanted, connect it in Vercel, then change `SITE_URL` (docs/DEPLOY.md).
2. Ask a Tamil reader to run `pnpm audio:review` and approve clips.
3. Ask native speakers to read samples of their language; the "Report an issue" link on each meaning opens a GitHub issue.
4. Optional: add a `SNYK_TOKEN` secret on GitHub for one more security scan.

# Decisions

Format: date — decision — why — alternative rejected.

## 2026-11-02 — TypeScript 6.0.3, not 7.0.2

Why: TypeScript 7 (native port) is `latest` on npm, but `typescript-eslint` declares `typescript >=4.8.4 <6.1.0`, so type-aware lint would break.
Rejected: TS 7 (unsupported by the lint toolchain today). Revisit when typescript-eslint supports 7.

## 2026-11-02 — ESLint 9.39.x, not 10

Why: `eslint-plugin-jsx-a11y` 6.10.2 peer range stops at ESLint 9; jsx-a11y is a non-negotiable lint rule set.
Rejected: ESLint 10 with peer-dep overrides (unsupported combination).

## 2026-11-02 — pnpm via Corepack

Why: pnpm is not installed globally on the dev machine; Corepack ships with Node 24 and pins the exact version through `packageManager` in package.json, without modifying the system.
Rejected: `npm i -g pnpm` (global system change).

## 2026-11-02 — Themes

Soft light is default and ignores system dark mode (owner dislikes dark shades). Soft sepia and an opt-in Soft dusk (desaturated slate-lavender, never pure black) are user-selectable.
Rejected: following `prefers-color-scheme` automatically.

## 2026-11-02 — Respect pnpm's minimumReleaseAge: Next 16.4.3, @vitejs/plugin-react 6.1.2

Why: pnpm 12's default supply-chain policy refuses packages published within the last day; Next 16.4.4 and plugin-react 6.2.x were released today. Waiting a release cycle is the point of the policy.
Rejected: adding `minimumReleaseAgeExclude` entries (pnpm offered to add them automatically; removed). Dependabot will pick up the newer versions.

## 2026-11-02 — Dependency install scripts disabled (`allowBuilds` in pnpm-workspace.yaml)

Why: esbuild, sharp and unrs-resolver ship platform binaries as optional dependencies; their postinstall scripts are not needed. Blocking scripts reduces supply-chain risk.

## 2026-11-02 — Local static server `scripts/serve-static.mjs`

Why: Playwright needs to serve `out/` with clean URLs (`/kural/1` → `kural/1.html`). A 60-line dependency-free server avoids adding `serve` or `http-server`.

## 2026-11-02 — Firefox e2e runs in CI only (for now)

Why: on the dev machine (Windows 11 Insider build 26300) Playwright's Firefox 157 binary fails to start with a Windows side-by-side configuration error even after a forced reinstall. Chromium and WebKit pass locally; CI (ubuntu) runs all three engines.
Rejected: changing system runtimes outside the project (CLAUDE.md §2).

## 2026-11-02 — Skills: pin and vendor, never run `@latest` remote code

See docs/SKILLS.md. web-design-guidelines rules are vendored at a pinned commit; AccessLint scan/diff/fix/audit and its MCP are skipped because they execute `npx -y …@latest`; ui-ux-pro-max is skipped because its script can write outside its own folder. AccessLint's contrast checker is replaced by axe-core in Playwright plus a unit test that checks token contrast ratios.

## 2026-11-02 — Canonical Tamil text v1 (CHECKSUM ENTRY)

Built by `pnpm validate:data --rebuild` from three pinned sources (docs/SOURCES.md).

- `data/canonical/kurals.ta.json` sha256 `c7ac7de585e24c320852a431778c407a57700c3ebea45658fb89062e316d9132`
- `data/canonical/structure.json` sha256 `88420da913cd484bc0596798f2513b160fb25b54da489adae678701831493a08`
  Any change to these hashes needs a new dated entry here with the new hash and the reason (enforced by `validate-data.ts`).

## 2026-11-02 — Cross-check method for the Tamil text

- Independent sources: tk120404 (primary), Project Madurai etext #1, Tamil Wikisource "திருக்குறள், மூலம்" (proofread from a 1997 printed edition). The suggested `vijayanandrp/Thirukkural-Tamil-Dataset` was rejected as a cross-check: its JSON has the same fields and text as tk120404, so it is not independent.
- tk120404 and Project Madurai are **not fully independent** either: kural 599 carries the same unassigned code point (U+0BA6) in both, which points to a shared Mylai-font conversion ancestry. Wikisource is the genuinely independent witness.
- Readings containing characters outside assigned Tamil script are disqualified before voting (encoding damage, e.g. U+0BA6/U+0BA7).
- Two-level vote: letters first (spaces ignored), then spacing inside the winning group (preference Wikisource → tk120404 → Project Madurai). No letter majority → Wikisource (tie-breaker per CLAUDE.md §6.2), except reviewed overrides that select an existing source reading: 254.1 and 895.1 → tk120404 (reasons in `scripts/validate-data.ts` and docs/SOURCES.md).
- Wikisource pages are aligned to chapters by content similarity (Dice ≥ 0.8, one-to-one), because page titles use different sandhi spellings and printed chapter/verse numbers contain typos.
- Line 2 ends with a full stop unless the reading ends with a question mark (15 kurals). Whitespace is collapsed to single spaces. No letters are ever edited.
  Rejected: shipping tk120404 as-is (it has encoding damage in kurals 483, 599, 1321 and typos such as 154 பொற்யுடைமை, 1202 தொனறு).

## 2026-11-02 — 13 iyals, not 9

The pinned structure file (tk120404 `detail.json`) divides Porul into seven iyals (Arasiyal, Amaichiyal, Araniyal, Koozhiyal, Padaiyiyal, Natpiyal, Kudiyiyal), giving 13 in total. CLAUDE.md §6.1 says to take ranges from the source and log mismatches. The validator asserts the 13 iyals tile chapters 1–133 with no gaps/overlaps and each sits inside one paal. The source's iyal name `படையில்` is a typo for `படையியல்` and is corrected in the structure (names are not the sacred text).

## 2026-11-02 — Transliteration repairs

tk120404 transliterations for kurals 50, 165, 479, 763, 876, 940, 967, 1141, 1192 contain U+FFFD (encoding damage) and 895 omits a word. They are repaired from the Tamil line (`TRANSLITERATION_FIXES`). Transliteration is a reading aid, not the sacred text. 46 kurals have a different word count in transliteration vs. Tamil (sandhi splits); word buttons always use the Tamil words.

## 2026-11-02 — Text tokens adjusted for contrast (pastels untouched)

`--ink-muted` light #556079 → #434b63 (4.67:1 on lavender, the darkest pastel; was 3.7:1), `--ring` light #4f67c0 → #4a5fb5. Dusk muted #e6e3f3. Every text token is asserted ≥ 4.5:1 on every surface in every theme by tests/unit/contrast.test.ts (replaces the AccessLint contrast-checker, see SKILLS.md). Sepia: warm paper with the same pastels desaturated.

## 2026-11-03 — Design direction

"Palm-leaf manuscript meets clean editorial": the couplet sits on a soft olai strip (leaf colour #fbf3dc) with two binding-string holes and a book-tinted spine (Aram sky, Porul periwinkle, Inbam blush). That strip is the single memorable element; everything else is quiet. Type: Noto Serif Tamil for the poem, Noto Sans Tamil for Tamil UI, Atkinson Hyperlegible Next for Latin (chosen for legibility on low-end phones, the reference user). All self-hosted via Fontsource with unicode-range subsets, so a script's font downloads only when that script is on screen.
Rejected: a display serif for Latin (competes with the poem, which must be the largest, most prominent text).

## 2026-11-03 — UI language: English + Tamil, applied after hydration

Pages are pre-rendered with English UI chrome; a saved Tamil UI preference is applied on the client (and `lang` on <html> before paint by theme-init.js). Long-form About/Privacy prose is English-only for now. Rejected: per-language routes (CLAUDE.md §4 keeps language a client preference).

## 2026-11-03 — No inline scripts in our code; JSON-LD injected post-build

React would need dangerouslySetInnerHTML for JSON-LD (forbidden, §6.6/§10). The theme bootstrap is an external, synchronous `/theme-init.js` (tiny, cached) to avoid a flash; JSON-LD is added to the exported HTML by a post-build script.

## 2026-11-03 — Base CSS in @layer base

Unlayered base rules (`a { color }`, `:lang(ta) { font-family }`) were silently beating Tailwind utilities, breaking contrast inside pastel pills and the poem's serif face. All base rules now live in `@layer base`; caught by axe in Playwright.

## 2026-11-03 — Tier 1 translations from English + Tamil plain meanings

Hindi, Telugu, Malayalam and Kannada were translated by subagents from the Tamil couplet plus the English (and, for some chapter ranges, Tamil) plain meanings. Several agents report working mainly from the English plus the couplet to fit context; recorded per range in docs/SOURCES.md. Love-book speaker labels follow the English meaning.

## 2026-11-05 — Hand-written service worker instead of Serwist

`@serwist/next` integrates as a webpack plugin; Next 16 builds with Turbopack by default and this is a static export. A ~120-line dependency-free worker (scripts/sw.template.js), finalised post-build with a content-hashed version and precache list, is easier to audit and meets every §10 rule: same-origin GET only, versioned caches deleted on activate, no opaque/non-OK responses cached, `/sw-kill.json` kill-switch checked at most hourly on navigation. Language packs live in a stable `kuralagam-data-v1` cache shared with the "Download for offline" UI.
Rejected: Serwist via webpack mode (forces a slower, legacy build path for one feature); next-pwa (unmaintained).

## 2026-11-05 — CSP: per-page meta hashes + strict header

Next's static export inlines page-specific hydration scripts (1,482 distinct hashes across 1,475 pages), far too many for one header. scripts/postbuild.ts writes a `<meta http-equiv="Content-Security-Policy">` with each page's own SHA-256 hashes; the header CSP keeps every other directive strict and uses `script-src 'self' 'unsafe-inline'` only as the outer bound. Both policies are enforced, so the effective script policy is hash-only. Verified in Playwright with the real headers (no CSP console errors, pages hydrate). Recorded in SECURITY.md.
Rejected: plain `'unsafe-inline'` (weaker); per-route header rules in vercel.json (~1,500 rules, beyond platform limits).

## 2026-11-05 — Other-language search after download: not yet

Search covers Tamil, transliteration and English. Downloaded language packs work offline for reading, but are not yet added to the search index (CLAUDE.md §6.5 "join the search after download"). Partial; listed in the final report.

## 2026-11-05 — JS budget: 130 KB is not reachable with the App Router; 176 KB shipped

Measured first-load JS for /kural/1 (module scripts, gzip): ~129 KB is the Next.js/React runtime baseline (react-dom 72 KB, router 46 KB, turbopack runtime) before any app code. App code was cut from ~190 KB to ~46 KB by: (1) Zod Mini with named imports on the client (full Zod stays build-time only; a namespace import had defeated tree-shaking), (2) removing Radix UI in favour of the native `<dialog>` element, (3) moving constants out of the Zod schema module. The legacy polyfill chunk is `noModule` and never downloaded by modern browsers. Lighthouse performance is 95–100 on mobile and desktop. Rejected: switching framework (Astro/Preact would meet 130 KB but abandons the decided stack, CLAUDE.md §4).
Dependency removed: `radix-ui` (native `<dialog>` gives focus trap, Esc and focus return with zero JS).

## 2026-11-05 — Lang-scoped CSS uses attribute selectors

`:lang(ta)` also matches every descendant, which re-set the poem's word spans to the sans face. Base rules now use `[lang|="xx"]` (and exact `[lang="ta"]` for the Tamil font, so `ta-Latn` transliteration keeps the Latin face).

## 2026-12-15 — v2 direction: gamified learning, old-Tamil theme, multi-book (owner request)

Full plan and research in docs/PLAN-v2.md. Key choices:

- Learning is a craft game ("restore the palm-leaf library"), not multiple choice. Ink (XP) is earned for recalling leaves that are due (research on gamification misuse: points for activity cause grinding). Mistake budget: ≤ 3 slips still counts as remembered.
- Forgiving daily lamp with one rest day per week; no leaderboards (no accounts, privacy, no loss-aversion pressure).
- Theme replaced: pastel → "olai" palette from Sangam-age materials (palm leaf, sandal, soot ink, turmeric, kumkum, indigo, laterite, betel). Large areas stay pale and warm (owner's dislike of harsh/dark shades); all text tokens re-verified ≥ 4.5:1. Themes renamed Palm leaf / Sandalwood / Lamplight.
- The five tiṇai (Tolkāppiyam) drive time-of-day ambience and the flower collectibles: the flower earned for restoring a bundle is the tiṇai of the hour you play.
- Sounds are synthesised in the browser (yāḻ pluck via Karplus–Strong, paṟai, muracu, conch, bell, stylus scratch): no audio files or licences; mute on every game screen.
- Sprites: one original SVG sheet (public/sprites/olai.svg). Lesson learned: an XML comment containing "--" made the whole sheet invalid; comments now avoid it.
- Entrance animations start from a visible state so a paused/throttled animation can never hide content.

## 2026-12-15 — Next.js 16.5.1 and a cross-spawn override

Next 16.4.3 started refusing to build because of a published advisory; upgraded to 16.5.1 (released 2026-12-07, inside the release-age policy). `pnpm audit` then showed critical/high cross-spawn advisories in the ESLint toolchain (dev-only); fixed with a pnpm override to ≥ 7.1.1. Two moderate minimatch advisories remain in typescript-eslint (dev-only; fix needs a breaking major) — accepted until typescript-eslint updates.

## 2026-12-15 — Human Tamil audio: pipeline built, clips held back until verified

Source: LibriVox "The 'Sacred' Kurral" read by Jothi Tharavant (Public Domain Mark 1.0), 133 chapter MP3s. `scripts/fetch-audio.ts` downloads them (data/raw/librivox, git-ignored); `scripts/audio-clips.ts` decodes each in headless Chromium, finds speech segments, aligns them to the ten couplets by dynamic programming (Tamil run length vs. syllable count at a per-chapter speaking rate, start anchored after the ~45–60 s LibriVox intro, end anchored before the short outro), encodes each couplet as Opus (WebCodecs, 24 kbps mono) and muxes Ogg Opus (~25–35 KB per kural).
Why held back: on real chapters the spoken markers, split lines and the ~7 s segment after each couplet (probably Pope's English) make some block boundaries ambiguous; chapter 2 aligned kurals 1–2 correctly but put one boundary a segment off around kurals 3–4. Shipping a clip that plays the wrong couplet would break honest provenance (CLAUDE.md §3.2), so clips and timings are git-ignored and every entry carries `verified: false`. Next step: a listen-and-tick review page for a Tamil reader; only verified clips ship, as a fallback where the device has no Tamil voice.
Rejected: shipping unverified clips; streaming chapter MP3s from archive.org at runtime (third-party request, CLAUDE.md §3.4).

## 2026-12-16 — Parallax landscapes of the five tiṇai

The home and Play headers sit in a layered vector landscape: one of the five tiṇai of the Tolkāppiyam, chosen by the visitor's hour (Marutham farmland at dawn, Paalai at noon, Neythal shore in the afternoon, Mullai forest at evening, Kurinji hills at night), captioned with its land and its classical time of day. All drawings are original inline SVG (palmyra palms, a thatched hut and kolam, a nadukal hero stone, a kattumaram, wild jasmine, kurinji blooms). Parallax: scroll and (mouse-only) pointer position become CSS variables, and each layer moves by its depth; it runs in one animation frame, and not at all under prefers-reduced-motion. Ambient motion (birds, waves, stars) is CSS only. Lamplight theme dims the scene instead of drawing a dark one. Section reveals use scroll-driven CSS with movement only, so text is never shown at reduced contrast (axe checks this).
Rejected: raster photos or illustrations (weight on slow networks, and licensing); a parallax library (one small hook is enough); gyroscope tilt (needs a permission prompt on iOS).

## 2026-12-16 — Recitation ships only after a person approves each clip

Pipeline split into align (timings for all 1,330 kurals, committed in data/audio/ta.timings.json), review (a local page on 127.0.0.1:4192, never part of the site, that plays each stretch from the chapter MP3 and records OK/Wrong with optionally adjusted times in data/audio/ta.review.json) and apply (encodes Ogg Opus only for OK kurals into public/audio/ta/, plus public/audio/ta.json listing them with credit; withdrawn approvals delete their clip). Chapters whose automatic fit was poor (101 of 133) keep their best guess, flagged ⚠, because the listener fixes them faster than a script that returns nothing. The review server checks Host (DNS rebinding), Origin and content type on writes, caps bodies and validates with Zod.
App: "Hear the recitation" renders only when the kural is in the verified list and the browser can play Ogg Opus (Safari/WebKit on some platforms cannot, so it hides there, consistent with §3.3); a failed load removes it; it stops speech synthesis so only one voice plays. Credit names the reader and links to LibriVox.
Service worker: range requests bypass it and only complete 200 responses are cached, so partial (206) audio responses are never stored.
Rejected: shipping clips from automatic alignment alone; an AAC fallback for WebKit (second encoder and double storage; revisit if many clips are approved).

## 2026-12-16 — Read-aloud: "ended without starting" means the voice cannot speak

Some engines (the Claude desktop browser pane, some Chromium builds without a speech backend) list voices but fire `end` at once without ever firing `start`, so the listen button looked dead. The controller now treats an utterance that ends before it starts as a failed voice: the language is marked unavailable (7-day cache), the polite toast is shown and its controls are removed, exactly as for `language-unavailable`. It also keeps a reference to the live utterance (Chrome can garbage-collect it and drop its events). The About page now says where read-aloud works and how to add a Tamil voice on Android, Windows and Apple devices.
Rejected: showing a disabled "no voice" button (CLAUDE.md §3.3 forbids it).

## 2026-12-16 — More game in the game: trail, quests, HUD, Catch

The Play page was a grid of cards and the lesson a single tile puzzle. Added: a trail map (each hall a snake path of bundle stones with 0–3 stars: half restored, fully restored, all gold; Kili the parrot perches on the next bundle; DOM order follows the trail so focus walks it); three daily quests from a deterministic pool (same for everyone on a day, one always about restoring leaves) with ink rewards claimed by a tap; a lesson HUD (Kili reacts to streaks and slips, a growing combo flame, hints that cost 5 ink); a fourth craft, Catch the falling leaves, used for every third new leaf and alternating with Mend for etched leaves; and a 1–3 star result with an animated reveal. Daily counters live in an optional, Zod-validated `daily` record in the existing game store (no schema version bump: old data still parses). Catch moves content for more than five seconds, so it has a pause control (WCAG 2.2.2) and rests in place under reduced motion. Nothing is ever locked: all bundles stay open, only their look changes.
Rejected: lives/hearts and timers that punish (they push learners to grind or quit); locking bundles behind earlier ones (the app is open for everyone).

## 2026-12-16 — Phase B part 2: Echo, First letters, Read across, the ritual, library files

- **Echo** needs something that can actually sound. A verified human clip is preferred (whole couplet, replayable); otherwise the device's Tamil voice speaks one word at a time and the next word is spoken inside the tap that answers the last (browsers that need a gesture allow it). With neither, Echo is never offered (CLAUDE.md §3.3) and the rotation uses the other crafts. If the voice fails mid-way, the craft writes the word instead so the leaf can still be finished. A flawless Echo counts toward the "Echo" seal.
- **First letters** is self-reported: the learner recites, reveals each word to check, then says "I knew it" or "Still learning". Guessing games would turn it into multiple choice, which the plan rules out. "Still learning" counts like a lesson with too many slips, so the leaf comes back soon. It is offered only for mended (tier 3+) leaves.
- **Craft tiers:** etch, catch and echo prove a leaf "etched"; mend and first letters prove it "mended". Rotation for etched leaves: mend, catch, echo (if it can sound), first letters (if mended), varied by leaf number and round.
- **Read across** sits on the Bind card. It offers the five script renderings (on the device) and the meaning in every other language that has this chapter (loaded only on request, labelled "written with AI"). Each new script or language stamps a seal counted by "Many tongues". Scripts and languages are in separate labelled rows, because Kannada, Malayalam and Telugu appear in both.
- **Kural-of-the-day ritual:** `/play/lesson?daily=1` shows the day's whole leaf with whatever audio the device has (nothing when none), then Etch; finishing pays +20 ink once per local day (stored as a claimed id in the daily record). The conch sounds on the tap that starts it, never on load.
- **Library file:** export is a JSON file built in memory (`kind: "kuralagam-library"` + the game state). Import is untrusted: size cap 256 KB, `kind` check, the same Zod schema as storage, and an explicit "Replace?" showing both ink totals. Nothing is uploaded.
- **Inbam hall by tiṇai mood:** each of chapters 109–133 is placed in a landscape by its akam theme (uripporul): union Kurinji (109–115, 129), separation Paalai (116, 128), patient waiting Mullai (121–123, 125, 127), pining Neythal (117–120, 124, 126), sulking Marutham (130–133). This is Kuralagam's own reading, shown as a flower on each stone with a legend, not a claim about a traditional arrangement.
  Rejected: auto-grading recitation with speech recognition (sends audio to servers in most browsers; breaks the privacy promise); a cloud sync for libraries (needs accounts).

## 2026-12-16 — Phase E: G. U. Pope's 1886 English verse, checked against the printed book

Source of the words: the `couplet` field of tk120404/thirukkural (unlicensed, so unshippable by itself, CLAUDE.md §6.3). It looked like Pope's verse; Pope's translation (1886) is in the public domain, so the field can ship **only where the printed book confirms it**. Witnesses: OCR of three Internet Archive scans of the 1886 book (University of Toronto copy, Digital Library of India copy, and the 1980 Asian Educational Services photographic reprint), kept untrusted and git-ignored in `data/raw/pope/`.

Method (`pnpm pope:verify`, `scripts/pope-verify.ts`, `scripts/lib/pope.ts`, unit-tested):

- Each couplet is aligned in order to the 1–4 consecutive English lines of each scan most like it (letters only, so OCR spacing and punctuation do not count), skipping Tamil that OCR read as junk.
- Word by word, the scans then **propose** changes: a word they print that the transcription lacks, a word it has that they do not, or a different real word every scan reads the same. Only words Pope uses somewhere in the translation are proposed, so OCR junk is never written in.
- **Every proposal needs a decision** in `data/translations/pope-review.json` (accept or reject, with the reason); the script fails while any is undecided. 95 proposals: 74 accepted (dropped words such as "though" in 618, misspellings such as "brith" → "birth", wrong words such as "slap" → "slay"), 21 rejected (OCR reading "I" as "1", "O" as "0", lost line starts). 10 manual corrections read directly from the scans, including the missing second line of 756. One printer's repeat ("itself itself", 974) is left out. One open question (1301, "profferred" vs OCR "preferred") is left as transcribed.
- A couplet ships only if a scan matches it at ≥ 0.92 letter similarity, or two scans at ≥ 0.85, and the match spans at least two printed lines (catches a missing half). After review all 1,330 pass; 1,275 match at ≥ 0.99. Lines are split where the book breaks them (1,300 couplets, 30 quatrains), and the closing "." "!" or "?" the transcription dropped is restored where two scans agree (1,287).

Shipping: `data/translations/pope-1886-en.json` (source `pope-1886-en`: kind translation, method human, quality verified, public domain), validated at build like meanings (§6.6 text rules, order, 2–4 lines). Rendered on the server into each `/kural/[n]` page under the meaning, in Pope's lines with his indented second line, with source, licence, a link to the scan and a report link; no client JavaScript and no fetch. The verified file is checksummed like the Tamil text: `220077bdb5c2717d92473ced492919b28cab5f7dd8a0d904f88db5fc920935ab`.

Rejected: shipping the field unverified (CLAUDE.md §6.3); applying OCR differences automatically (OCR loses words far more often than the transcription adds them; the first automatic pass would have deleted "jackal" in 500 and "To" in 443); re-OCRing the page images (heavier, and three existing OCRs that agree are stronger evidence than one new one).

## 2026-12-17 — Phase F: Tier 2 meanings, batch 1 (ten standard languages)

Languages: Marathi, Gujarati, Bengali, Punjabi, Odia, Assamese, Urdu, Nepali, Sinhala, Sanskrit (`kuralagam-mt-<lang>`, method ai, quality standard, CC BY 4.0). No `ANTHROPIC_API_KEY` is set, so per CLAUDE.md §7 the translation is done by Claude subagents writing the same files `scripts/translate.ts` would.

- **Inputs:** the Tamil couplet and the English Kuralagam Plain Meaning for each kural (`pnpm translate:prep` writes them, ten kurals per chapter, to git-ignored `data/translate-work/`). The Tamil plain meaning was left out of the input to keep each request small enough for 33 chapters; the English one was written from the Tamil and says the same thing. This differs from Tier 1, which also had the Tamil plain meaning.
- **Waves:** one subagent per language writes chapters 1–34 and a glossary of fixed renderings (`docs/glossaries/<lang>.md`); then three subagents per language write 35–67, 68–100 and 101–133 from the same glossary and a shared brief, so the terms stay the same across the book. Files are written one chapter at a time, so an interrupted run leaves only whole, valid chapters.
- **New check:** `validate-data.ts` now fails a meaning whose letters are less than 85% in the language's own script (`scriptShare`), so stray Tamil or Latin words, or a wrong-script file, cannot ship.
- **Partial languages ship.** A language appears in the picker once it has any chapter; chapters it does not have yet fall back to English with the "Not yet available in {language}" note (CLAUDE.md §11). Coverage per language is printed by the validator and recorded in PROGRESS.md.
- **Choices the translators flagged, kept consistent with Tier 1:** kural 1 ஆதி பகவன் is transliterated in every language; அந்தணர் (30) is kept as a transliterated word, as in the English; பார்ப்பான் (134) is "Brahmin", faithful to the Tamil; the fortune goddess (84, 167, 179) is named generically; plants with no common local name (anicham 90) are transliterated, and ones with a local name use it (kunri 277 as gunja / kuch / olinda); interpretive couplets (8, 234, 254, 330) follow the English plain meaning. Kural 59: the English plain meaning says "lion", following Parimelazhagar's gloss of ஏறு as the male lion; some translators noted ஏறு can also mean a bull, and all follow the English.
- **Urdu:** இறைவன் is rendered مالک, a neutral "Lord", not خدا; RTL is set on the meaning block only (§7).

Rejected: translating from another language's translation (§7); waiting for every language to reach 133 chapters before shipping any (the fallback already handles gaps, and partial work would otherwise sit unpublished).

## 2026-12-20 — Publishing: GitHub repository and Vercel (owner request)

The owner asked for the project to be pushed to GitHub and deployed to Vercel. Before the first push the local commits' author address was changed from the owner's personal e-mail to their GitHub no-reply address (`<id>+iKrinc@users.noreply.github.com`), so a public repository does not publish the personal address. This rewrote only unpushed local history (nothing had been pushed, so nothing was force-pushed). The repository is public because the project is open by design (§1). Local tooling note: Node 26 no longer bundles corepack, so locally pnpm runs from its cached copy; Vercel and CI still use `corepack enable pnpm` with their own Node.

## 2026-12-24 — First CI run on GitHub: advisories and Linux-font layout

- **Advisories (all dev tooling, none in the shipped site):** `pnpm-workspace.yaml` overrides now force patched vite (critical, dev-server code execution), parse5, semver 6 and minimatch. minimatch goes from 10 to 11, a major step for typescript-eslint, which has no patched 10.x; lint passes with it. Remove an override once its parent package asks for a patched version itself.
- **Layout:** CI's Linux fonts are wider than Windows', which showed that a long Tamil chapter title could push `/browse` 6 px wider than the screen. Chapter cards now shrink and break such a word.
- **Accessibility:** the sources table on `/about` scrolls sideways on phones, so it is now a labelled region the keyboard can reach.
- **Dependabot:** pull requests failing CI are not merged just because they exist; they are rechecked against the fixed `main`.

**Site address:** `SITE_URL` was `kuralagam.app`, which has not been bought, so canonical links, the sitemap, share previews and image cards on the live site pointed nowhere. It is now `kuralagam.vercel.app`; DEPLOY.md says when to change it.

## 2026-12-29 — Dependency updates

The open Dependabot updates were applied together, tested as one change, instead of merged one by one (each merge to `main` cancels the CI run before it).

- **Applied:** the minor-and-patch group (Next 16.5.3, Vitest 5.1, Tailwind 4.3.5, Prettier 3.10 and others; its CI failure was only Prettier's new table spacing in five files), jest-dom 8, jsdom 31, and the GitHub Actions updates, each checked against its release tag's commit. CodeQL's two steps must move together; separately each one fails.
- **Playwright stays at 1.64.1.** Windows Smart App Control blocks a file in 1.66's WebKit build on the development machine, and WebKit is checked locally before every release. Retry with a later version.
- **`@types/node` stays on 24**, the Node version CI and the build use; Dependabot now ignores its major versions.
- `E2E_PORT` lets a second checkout test its own build; without it Playwright silently reuses the server of the first one.

## 2026-12-30 — Tier 3: order, terms and East Asian fonts

- **Order:** world languages come before the experimental Tier 2 ones, because the model's output in them is more reliable and they reach more readers. First: Spanish, French, Arabic, Simplified Chinese. The process is the one of 2026-12-17; the glossaries are in `docs/glossaries/`.
- **Neutral terms:** the Arabic uses الرب and avoids wording that echoes scripture; the Chinese avoids Confucian and Buddhist terms (君子, 业, 慈悲). Both would add a doctrine the Tamil does not state.
- **Fonts:** Chinese (each form), Japanese and Korean now have their own system font lists. The shared list put a Japanese font before the Chinese one on Windows, so characters it lacked came from a second font and weights mixed inside a sentence.

## 2026-12-30 — Phase G: works as data

- **Model:** a book is a manifest, a tree of groups of any depth, and numbered units of any number of lines. `docs/ARCHITECTURE.md` says how to add one.
- **The Thirukkural's files did not move** to `data/works/thirukkural/`, which PLAN-v2 proposed. Its manifest points at them and an adapter reads them in the shared shape. Moving them would rewrite the checksummed paths of the base text and every script and URL that uses them, for no gain to a reader.
- **No generic reading pages yet.** Next's static export fails on a dynamic route with no entries, and pages designed without a real second book would be guesses. They come with the first work added.
- **No second work was added:** its text needs its own sources, cross-check and licence record, as the Thirukkural's did.

## 2026-12-30 — Fresh-context review before release

A reviewer that had not seen the code being written reported 15 problems; all are fixed, most with a test (`tests/e2e/review-fixes.spec.ts`, `offline.spec.ts`, `tests/unit/meaning.test.ts`). Choices made on the way:

- **Online voices are off by default.** Chrome and Edge list voices that send the text to Google or Microsoft, while the privacy page promised on-device audio. Only on-device voices are now used; "Allow online voices" in the menu (shown only where such voices exist) turns the others on. The cost: a desktop with only an online Tamil voice shows no Tamil audio until the reader opts in. Rejected: using them silently, or dropping them altogether.
- **AI label everywhere.** Every place that shows a meaning, and copied text and image cards, now says "Written with AI". Pages without the source list decide by the source id (`kuralagam-…`); a unit test compares that rule with each source's recorded method.
- **Offline pages.** Links inside the app fetch route data, not HTML, so the page tells the worker its address and the worker stores the HTML once. It costs about 10 KB compressed per page read.
- **`?lang=`** is removed from the address as soon as the reader picks languages; before, the linked language could not be removed.
- **`_headers`** no longer repeats `Cache-Control` for all files, because Cloudflare Pages and Netlify join the values of every matching rule. `vercel.json` is unchanged.
- **Poem words** are 44 px high but not 44 px wide: padding short words would break the verse's spacing, and WCAG 2.2 AA asks for 24 px.

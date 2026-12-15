# Kuralagam v2 — "The Palm-Leaf Library" (ஓலைச்சுவடி நூலகம்)

Date: 2026-12-15. Supersedes the v1 product direction where it conflicts; every v1 non-negotiable (sacred Tamil text, honest provenance, capability-gated audio, no third-party runtime requests, WCAG 2.2 AA, fallbacks, open for everyone) still holds.

## 1. What changes

1. **Learning becomes a game** — not a quiz. The learner is an apprentice scribe restoring a damaged palm-leaf library. Every activity is a _craft_ done with the hands (etching, mending, binding, listening), with sound and animation, progression, ranks and achievements.
2. **Translations are first-class** — meanings in as many languages as possible, _and the couplet itself_ in other languages and scripts.
3. **Real pronunciation audio** — a human Tamil recitation of all 1,330 kurals (public domain), plus on-device speech for other languages.
4. **Old-Tamil look** — palm leaves (ஓலை), cord-bound bundles (கட்டு), stylus (எழுத்தாணி), soot-and-turmeric ink, oil lamps (அகல் விளக்கு), kolam borders.
5. **Built for more books** — the Thirukkural is the first "work"; Naladiyar, Aathichoodi, Tolkappiyam, Bhagavad Gita and others can be added as data, without code changes.

## 2. Research summary (sources in §10)

- **Scripture and verse memory apps that work** layer _collections_ (mastered verses fill a personal collection), _visible mastery tiers_, gentle _streaks_ and _spaced review_ over game-style exercises (gap fill, first letters, ordering, typing). Examples: EdenGo, VerseUp, Verses, Remember Me, Scripture Duck.
- **Duolingo lessons**: streaks and XP drive return visits, but research on gamification misuse shows learners start optimising for points instead of learning when XP rewards _activity_ rather than _recall_. Design consequences for us:
  - XP (here: **ink**) is earned for _correct recall after a delay_, not for tapping through.
  - The streak is a **lamp**, and it is forgiving: one "rest day" a week keeps the flame (no loss-aversion pressure on children).
  - No public leaderboards by default (no accounts, privacy). Optional "share your library" card instead.
- **Public data found**
  - **Audio**: LibriVox _The 'Sacred' Kurral_ read by Jothi Tharavant — 133 chapter recordings, **Public Domain Mark 1.0** (archive.org `tiruvalluva_1807_librivox`). Silence analysis of chapter 1 shows a regular per-kural pattern (marker, Tamil line 1, Tamil line 2, marker, a ~7 s segment that is most likely Pope's English verse — to be confirmed by a listener). Per-kural Tamil clips can be cut from it.
  - **English verse translation**: G. U. Pope, 1886 (public domain) — Wikisource transcription (`Tirukural - tr. Pope - 1886.djvu`) and archive.org OCR (`sacredkurralofti00revg`). To be verified page by page against the scan before shipping.
  - Other public-domain renderings exist (Graul, German 1856; Ariel, French 1848, partial; Beschi, Latin c. 1730, books 1–2; Drew/Lazarus, English) but only as scans/OCR; each needs proofreading before it can ship. Listed as v2.x data tasks.
  - **Open TTS** for future pre-recorded audio in other Indian languages: AI4Bharat Indic Parler-TTS (model card: Apache-2.0) and IndicF5 (MIT per AIKosh) — licences to be confirmed on the official cards before use.

## 2a. Theme research: the ancient Tamil land (தமிழகம்)

The look, sound and world of the game come from Sangam-age Tamil culture, not from a generic "ancient" style.

**The five landscapes (ஐந்திணை, Tolkāppiyam).** Classical Tamil poetry divides the land into five _tiṇai_, each named after a flower and bound to a time of day, a season, a mood of love, a deity, a people and music:

| Tiṇai            | Land              | Flower                       | Time     | Mood (akam)            | Colour key                |
| ---------------- | ----------------- | ---------------------------- | -------- | ---------------------- | ------------------------- |
| குறிஞ்சி Kuṟiñci | mountains         | kurinji (blue Strobilanthes) | midnight | union                  | misty blue-violet         |
| முல்லை Mullai    | forest, pasture   | jasmine                      | evening  | patient waiting        | jasmine cream, leaf green |
| மருதம் Marutam   | farmland, rivers  | marutham                     | dawn     | lovers' quarrel (ஊடல்) | paddy green, dawn rose    |
| நெய்தல் Neytal   | seashore          | blue water-lily              | sunset   | longing                | sea teal, sunset coral    |
| பாலை Pālai       | parched wasteland | pālai (Wrightia)             | noon     | separation             | laterite red, sun ochre   |

How the game uses it:

- **Time-of-day ambience**: the library's light follows the real clock through the five tiṇai (dawn Marutam → noon Pālai → evening Mullai → sunset Neytal → midnight Kuṟiñci): sky tint, lamp glow and a tiṇai flower in the corner. Soft and subtle; off under reduced motion.
- **The Inbam hall is arranged by tiṇai mood**: the third book is akam poetry, so its chapters sit in the landscape of their mood (for example chapters 131–133, on ūḍal, in Marutam; the separation chapters in Pālai). Mapping recorded in data, reviewed against the chapter themes.
- **Collectibles**: the five tiṇai flowers are earned as you restore bundles; a full garland of all five is a major achievement.

**Palm-leaf craft (ஓலைச்சுவடி).** Tamil manuscripts were _incised_ with a metal stylus (எழுத்தாணி) on cooked, dried palm leaves, and the grooves were then smeared to make the letters visible. Each leaf normally has **two holes** for the binding cord (கயிறு), and bundles are protected by wooden covers. The Etch craft follows this exactly: carve first (pale grooves), then rub to reveal the letters.

**Sound world.** Sangam texts describe the **yāḻ** (a harp-like stringed instrument), the **paṟai** (a frame drum used for public announcements) and the **muracu** (a war and victory drum). Our synthesised palette: yāḻ pluck for each correct word, paṟai for announcements (new achievement), muracu roll for rank-up, a conch (சங்கு) for the day's first lesson, a stylus scratch and leaf rustle for crafting.

**Material culture for art.** Keezhadi finds (Tamil-Brahmi inscribed potsherds, terracotta figurines and beads, ring wells, dye tanks) inspire decorative details: terracotta-coloured seals for achievements, potsherd fragments as "word fragments" in Mend, a Tamil-Brahmi style flourish on the title (decorative only; dating of the script is debated, so no historical claims are made in the UI).

**Palette (natural pigments, kept light and warm).** Leaf straw `#f2e6c6` and sandal `#ead7b0` surfaces; incised-letter ink `#3a2c1e` (warm soot, not black) for text; turmeric `#d9a03a`, vermilion/kumkum `#b4492e`, indigo `#34507e`, laterite `#9a4f2c`, betel green `#5b7a3e` as accents. The owner dislikes very dark or harsh shades, so large areas stay pale; every text token is re-checked at ≥ 4.5:1.

## 3. The game: "Olai — restore the library"

**Story frame (light, one screen):** a monsoon flood has damaged the old palm-leaf library of Valluvar's verses. You are the apprentice scribe. Each chapter is a **bundle (கட்டு)** of ten leaves; each kural is a **leaf (ஓலை)**. Restore them and the library's lamps come back to life.

### 3.1 Crafts (activities) — no multiple choice

| Craft                           | What you do                                                                                                                        | What it trains             | Feel                        |
| ------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- | -------------------------- | --------------------------- |
| **Etch** (எழுது)                | Tap the scattered words in order; the stylus carves each into the blank leaf, then soot is rubbed in and the letters appear in ink | word order, full recall    | scratch sound, ink bloom    |
| **Mend** (சீர்செய்)             | Insects have eaten words: drag the right fragment into each hole (distractors are real words from the same bundle)                 | key words                  | leaf patch "settles"        |
| **Echo** (ஒலி)                  | Hear the recitation (human voice) and tap words as you hear them, in rhythm                                                        | pronunciation, listening   | yazh pluck per correct word |
| **First letters** (முதலெழுத்து) | Only each word's first letter is shown; recite and reveal                                                                          | recall without crutches    | lamp brightens              |
| **Bind** (கட்டு)                | String a leaf to its meaning on the cord (in your language)                                                                        | understanding              | cord tightens, bell         |
| **Read across languages**       | Read the leaf in another language/script; collect "language seals"                                                                 | translation, other scripts | seal stamp                  |

Each craft is short (20–60 s). A **lesson** = 3 crafts on 1–3 leaves. Difficulty adapts: more hints first, fewer as mastery grows.

### 3.2 Mastery and spaced review

Each leaf has a mastery tier shown on the leaf itself: **found** (bare leaf) → **etched** (ink lines) → **mended** (cord hole + thread) → **lit** (golden edge). Leaves "fade" on a spaced-repetition schedule (SM-2-lite: 1, 3, 7, 16, 35 days); faded leaves appear in the **Lamp room** for quick re-lighting. Ink (XP) is only awarded for successful recall of a leaf that was due — so the game rewards remembering, not grinding.

### 3.3 Progression, ranks and rewards

- **Ink** (மை) = XP. **Rank** by total ink: மாணாக்கர் Student → எழுத்தர் Scribe → ஏடெழுதி Copyist → புலவர் Poet → ஆசான் Teacher → சான்றோர் Sage (6 ranks, ~level curve 1.6×).
- **Lamp** (விளக்கு) = daily flame, one free rest day per week, never shames.
- **Library map**: three halls (அறம், பொருள், இன்பம்) with shelves of bundles; restored bundles glow; the map is the main progress screen.
- **Achievements** (badges drawn as seals/kolams): First leaf · A full bundle · Ten bundles · Hall of Aram restored · 7-lamp week · Echo master (100 % in Echo) · Polyglot (read a leaf in 3 languages/scripts) · Night scribe · Kural 1 by heart · All 1,330 leaves lit.
- **Kural of the day** ritual: open the day's leaf, hear it, etch it → bonus ink.

### 3.4 Sound and motion

- **Sounds are synthesised in the browser** (Web Audio): stylus scratch (filtered noise), temple bell (inharmonic partials), yazh/veena pluck (Karplus–Strong), conch swell for rank-up, soft paper rustle. No audio files, no licences, tiny. Master volume + mute, off by default until the first tap (autoplay rules).
- **Animations** (CSS + SVG): leaf unfurl, ink bloom, lamp flicker, cord tighten, seal stamp, particle "turmeric dust". All disabled or simplified under `prefers-reduced-motion`.

### 3.5 Sprites

One hand-drawn **SVG sprite sheet** (`public/sprites/olai.svg`, `<symbol>`s): palm leaf (blank/inked/torn/gold), bundle with cord and wooden covers, stylus, oil lamp (lit/unlit/glow), insect, seal/stamp frames, kolam corner, rank emblems, achievement badges, hall icons. Original artwork, recolourable via CSS variables, one HTTP request.

### 3.6 Privacy

All progress lives on the device (localStorage, Zod-validated). Optional export/import of the whole library as a file. No accounts, no leaderboards.

## 4. Translations (couplet and meaning)

1. **Meanings** in all registry languages (Tier 1 done: ta, en, hi, te, ml, kn; next Tier 2 Indian languages, then Tier 3 world languages), AI-translated and labelled, 5 % back-translation spot checks per language.
2. **The couplet in other scripts** (exact, algorithmic): Tamil → Devanagari, Telugu, Kannada, Malayalam, Bengali, Gujarati, Gurmukhi, Odia, Sinhala, and ISO 15919 Latin. Tamil-script conversion is deterministic (table-based, unit-tested), so anyone can _read the original sound_ in their own script. Shown with a note: "Tamil, written in X script".
3. **The couplet translated** (verse renderings): Pope's English verse (1886, public domain, verified against the scan); later Graul (German), Beschi (Latin), Ariel (French) after proofreading. AI verse renderings in other languages only if clearly labelled.
4. Couplet translations and script renderings join **Read across languages** in the game.

## 5. Audio pronunciation

- **Tamil couplet (human voice)**: LibriVox chapter recordings → per-kural timings by silence analysis (decoded in headless Chromium at build time) → per-kural Tamil clips (two lines), compressed for the web, self-hosted under `/audio/ta/`. Credits shown on every clip ("Read by Jothi Tharavant, LibriVox, public domain").
- **Word by word** stays on device speech (exact word clips are not available from the recording).
- **Other languages**: on-device speech (capability-gated, unchanged); future: pre-generated clips from an open TTS model where licences are confirmed.

## 6. Multi-book architecture

- Data moves to `data/works/<work-id>/` with a `work.json` (id, titles, script, structure levels such as _paal → iyal → adhikaram → kural_, unit name, licence, sources). The Thirukkural becomes `works/thirukkural`.
- Code is generic over a **verse unit** (lines → words) and a **tree of groups**; games, audio, search and translations take a work id.
- URLs stay stable for the Thirukkural (`/kural/n`, `/chapter/n`); new works get `/<work>/...`.

## 7. Phases

| Phase | Scope                                  | Output                                                                                                                                      |
| ----- | -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| A     | Olai theme, sprite sheet, sound engine | redesigned shell and kural page; `public/sprites/olai.svg`; `src/lib/sound/`                                                                |
| B     | Game core                              | progress store (mastery, SRS, ink, ranks, lamp, achievements), crafts **Etch** and **Mend**, lesson runner, Library map, achievement toasts |
| C     | Couplet in other scripts               | Tamil→Brahmic/ISO transliteration with tests; shown on kural page and in game                                                               |
| D     | Human Tamil audio                      | LibriVox timing pipeline, per-kural clips, Echo craft                                                                                       |
| E     | Pope English verse                     | Wikisource/OCR ingest, verification, "translation" layer                                                                                    |
| F     | More meaning languages                 | Tier 2, then Tier 3                                                                                                                         |
| G     | Multi-book data model                  | `works/` restructure, generic routes                                                                                                        |
| H     | Remaining crafts                       | First letters, Bind, Read-across; Kural-of-the-day ritual; share card for the library                                                       |

## 8. Decisions taken (log in DECISIONS.md)

- Games are crafts, not multiple choice; ink is earned for recall of due leaves.
- Forgiving lamp streak with a weekly rest day; no leaderboards.
- Sounds synthesised (no audio assets); a mute switch on every screen.
- Theme changes from pastel to old-Tamil palm-leaf (owner's new direction). The olai palette stays soft and warm, never harsh or very dark, and every text token is re-verified for contrast.

## 9. Owner checks

- Listen to one LibriVox chapter (e.g. chapter 1 at 1:00) to confirm the ~7 s segment after each couplet is Pope's English verse (affects how we label and cut clips).

## 10. Sources

- Scripture-memory apps: [EdenGo](https://play.google.com/store/apps/details?id=com.edengo.app), [VerseUp](https://apps.apple.com/gb/app/verseup/id6759058151), [Verses](https://apps.apple.com/us/app/id939461663), [Remember Me](<https://en.wikipedia.org/wiki/Remember_Me_(software)>), [Scripture Duck](https://apps.apple.com/app/id6751727207)
- Gamification: [When Gamification Spoils Your Learning (arXiv 2203.16175)](https://arxiv.org/pdf/2203.16175), [Why Duolingo's gamification works and when it doesn't](https://dev.to/pocket_linguist/why-duolingos-gamification-works-and-when-it-doesnt-1d4), [Deconstructor of Fun on Duolingo](https://www.deconstructoroffun.com/blog/2025/4/14/duolingo-how-the-15b-app-uses-gaming-principles-to-supercharge-dau-growth), [ATD: 1,000 days of Duolingo](https://www.td.org/content/atd-blog/what-1-000-days-of-duolingo-taught-me-about-microlearning-and-gamification)
- Audio: [LibriVox recording on archive.org](https://archive.org/details/tiruvalluva_1807_librivox)
- Translations: [Tirukkural translations (Wikipedia)](https://en.wikipedia.org/wiki/Tirukkural_translations), [Pope 1886 on Wikisource](https://en.m.wikisource.org/wiki/Page:Tirukural_-_tr._Pope_-_1886.djvu/5), [Pope 1886 OCR on archive.org](https://archive.org/stream/sacredkurralofti00revg/sacredkurralofti00revg_djvu.txt), [German translations](https://en.wikipedia.org/wiki/Tirukkural_translations_into_German), [French translations](https://en.wikipedia.org/wiki/Tirukkural_translations_into_French), [Latin translations](https://en.wikipedia.org/wiki/Tirukku%E1%B9%9Fa%E1%B8%B7_translations_into_Latin)
- Ancient Tamil land and culture: [Sangam landscape (Wikipedia)](https://en.wikipedia.org/wiki/Sangam_landscape), [Eco-regions during the Sangam age](https://compass.rauias.com/ancient-history/eco-regions-during-sangam-age/), [Ancient Tamil music](https://en.wikipedia.org/wiki/Ancient_Tamil_music), [Yazh](https://en.wikipedia.org/wiki/Yazh), [Parai](https://en.wikipedia.org/wiki/Parai), [Keezhadi excavation site](https://en.wikipedia.org/wiki/Keezhadi_excavation_site), [The Wire on Keezhadi and Tamil-Brahmi dating](https://thewire.in/the-sciences/keezhadi-excavation-tamil-nadu-sangam-era-asi-tamil-brahmi), [Wilden, Tamil manuscript terminology (CSMC Hamburg)](https://www.csmc.uni-hamburg.de/publications/mc/files/articles/mc05-articles-wilden.pdf)
- Palm-leaf manuscripts: [Cornell preservation tutorial](https://chinapreservationtutorial.library.cornell.edu/content/palm-leaf-manuscripts), [Google Arts & Culture: palm leaf manuscripts of South Asia](https://artsandculture.google.com/story/IAUBsKvHCIfh_g)
- Open TTS: [Indic Parler-TTS model card](https://huggingface.co/ai4bharat/indic-parler-tts-pretrained/blob/03e55d4ebeea2face0371d2873436231b2d6cbd1/README.md), [IndicF5](https://huggingface.co/ai4bharat/IndicF5)

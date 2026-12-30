# Accessibility

Target: **WCAG 2.2 AA**, keyboard-complete, screen-reader-correct.

## Automated checks (every CI run)

- **axe-core** in Playwright on 14 routes × 5 viewports (360×640, 390×844, 768×1024, 1280×800, 1440×900) × Chromium, Firefox and WebKit: zero serious or critical violations (WCAG 2.0/2.1/2.2 A and AA tags).
- **Token contrast**: `tests/unit/contrast.test.ts` asserts every text token (ink, muted, link) is at least 4.5:1 on every surface (page, card, sky, periwinkle, lavender, blush, leaf) in all three themes.
- **No horizontal scroll** at any tested width; **Lighthouse accessibility 100** on `/`, `/kural/1` and `/browse` (desktop and mobile).

## Built in

- Skip link; visible `:focus-visible` ring (3 px); logical focus order; focus moves to `<main>` on client-side navigation.
- Keyboard: `/` focus search, `←`/`→` previous/next kural, `?` shortcut help, `Esc` closes dialogs. All dialogs are native `<dialog>` (focus trap, Esc, focus return).
- `lang` on every text run: the poem is always `lang="ta"`, transliteration `lang="ta-Latn"`, meanings carry their language, and RTL meanings set `dir="rtl"` on the meaning block only.
- Audio: a polite `role="status"` live region announces playback; toggles expose `aria-pressed`; speak buttons on words have labels ("Hear “அகர”"). Audio controls that cannot work are removed, never shown disabled.
- Buttons, links in navigation and form controls are at least 44×44 px. Words in the poem are 44 px high and as wide as the word, so the verse keeps its natural spacing; safe-area insets; pinch-zoom never disabled; Indic line-height ≥ 1.75.
- `prefers-reduced-motion` (all transitions off), `prefers-contrast: more` (muted text becomes full ink) and forced-colours mode (borders on leaves and cards) are respected.
- No colour-only meaning: AI and experimental labels are text badges; quiz answers use text plus strike-through.

## Manual-equivalent passes (2026-11-05)

| Check                                                                                      | Result                                                                                        |
| ------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------- |
| Keyboard-only navigation of home → browse → chapter → kural → language picker → favourites | All reachable and operable; arrow keys page kurals                                            |
| 200% zoom / 320 px reflow                                                                  | No horizontal scroll (Playwright at 360 px; layout is single-column)                          |
| Language with no voice                                                                     | Audio controls absent from the DOM (Playwright case b; real browser with English-only voices) |
| Voice failing on first use                                                                 | Controls removed, one toast (Playwright case c)                                               |
| RTL, CJK and Cyrillic meanings (Urdu, Japanese, Russian) at 320 and 1280 px                | Direction, layout and axe checked in Playwright (`languages.spec.ts`, 2026-12-30)             |
| Offline                                                                                    | Offline banner; cached pages and downloaded packs work; `/offline` for uncached routes        |

Not yet exercised: real screen readers (NVDA, JAWS, VoiceOver, TalkBack) — needs a human tester.

## Reporting

Please report accessibility problems through a GitHub issue; they are treated as bugs.

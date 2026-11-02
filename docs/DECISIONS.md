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

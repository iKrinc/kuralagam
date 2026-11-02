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

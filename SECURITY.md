# Security policy

## Reporting a vulnerability

Report privately through **GitHub Security Advisories** ("Report a vulnerability" on the repository's Security tab). Please do not open a public issue. We aim to acknowledge within 7 days and to fix or mitigate high-severity issues within 30 days, and will credit you unless you prefer otherwise.

## Design

- **Static site**: no server code, API routes, database, accounts or cookies. The only persistence is the visitor's own localStorage (preferences, favourites, study progress, audio-capability cache), which is treated as untrusted: every read is in try/catch, size-capped and Zod-validated, with an in-memory fallback.
- **No third-party requests at runtime**: fonts, scripts and data are self-hosted; a Playwright test fails on any cross-origin request. No analytics.
- **No HTML injection**: `dangerouslySetInnerHTML`, `eval` and inline event handlers are forbidden (ESLint `react/no-danger`, a post-build check for inline handlers and `javascript:` URLs). Data is validated at build time: no HTML, control, bidi-override or invisible characters (ZWJ/ZWNJ allowed). Only same-origin and `https:` links are rendered; external links use `rel="noopener noreferrer"`. `?lang=` and `?q=` are validated against allowlists and length limits.

## Headers

Generated from one source (`scripts/lib/headers.ts`) into `vercel.json` and `public/_headers`, and unit-tested:
`Content-Security-Policy` (default-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'; upgrade-insecure-requests; …), `Strict-Transport-Security: max-age=63072000; includeSubDomains`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy` (camera, microphone, geolocation, payment, usb, browsing-topics all off), `Cross-Origin-Opener-Policy: same-origin`, `Cross-Origin-Resource-Policy: same-origin`.

**Script CSP**: Next's static export inlines page-specific hydration scripts, too many to list in one header. Each HTML page therefore carries a `<meta http-equiv="Content-Security-Policy">` with that page's exact SHA-256 script hashes (written post-build), while the header's `script-src` is `'self' 'unsafe-inline'` only as an outer bound. Browsers enforce both policies, so the effective script policy is `'self'` plus hashes. Recorded in docs/DECISIONS.md. `style-src` allows `'unsafe-inline'` (React style attributes).

## Service worker

Same-origin GET only; versioned caches deleted on activate; never caches opaque or non-OK responses; kill-switch at `/sw-kill.json` (see docs/DEPLOY.md).

## Supply chain

Minimal dependencies (Next, React, Zod, MiniSearch, Fontsource fonts), each justified in docs/DECISIONS.md; lockfile committed; pnpm's minimum-release-age policy on; dependency install scripts blocked. CI (`.github/workflows/security.yml`) runs `pnpm audit`, OSV-Scanner, gitleaks, CodeQL and, when `SNYK_TOKEN` is set, Snyk; it also produces a CycloneDX SBOM. All GitHub Actions are pinned to full commit SHAs; workflow permissions default to read-only. Dependabot updates npm and Actions weekly.

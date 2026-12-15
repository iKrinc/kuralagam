# Deploy

Kuralagam is a static export (`out/`). It needs **no environment variables and no secrets** to build or run. Production is `main`; every pull request gets a preview.

## What the owner must do (needs your accounts)

1. **Create the GitHub repository and push** (this was not done automatically; see the final report in PROGRESS.md):
   ```bash
   # on github.com: create an empty public repository named kuralagam (no README, no licence)
   git remote add origin https://github.com/<your-account>/kuralagam.git
   git push -u origin main
   ```
2. **Connect Vercel** (dashboard → Add New → Project → Import the repository). Settings come from `vercel.json`:
   - Framework preset: _Other_ (`framework: null`), install `corepack enable pnpm && pnpm install --frozen-lockfile`, build `pnpm build`, output `out`. No environment variables.
   - If the install step fails on the pnpm version, add the environment variable `ENABLE_EXPERIMENTAL_COREPACK=1` (Project → Settings → Environment Variables) and redeploy.
3. **Buy the domain** `kuralagam.app` (checked available on 2026-11-02; `.com` was taken) at any registrar, then in Vercel → Project → Settings → Domains add `kuralagam.app` and `www.kuralagam.app`.
4. **DNS** at the registrar (Vercel shows the exact values):
   - `kuralagam.app` → `A 76.76.21.21`
   - `www` → `CNAME cname.vercel-dns.com`
   - `.app` is HSTS-preloaded: it only works over HTTPS, which Vercel provisions automatically.
5. **Verify** after the first production deploy:
   ```bash
   curl -sI https://kuralagam.app/kural/1 | grep -iE "content-security|strict-transport|x-content-type|referrer|permissions|cross-origin"
   ```
6. Optional: add `SNYK_TOKEN` as a GitHub Actions secret to enable the Snyk job in `security.yml`.

## Cloudflare Pages / Netlify (alternative)

Build command `corepack enable pnpm && pnpm install --frozen-lockfile && pnpm build`, output directory `out`. Headers come from `out/_headers` (generated from the same source as `vercel.json`). Both serve `kural/1.html` at `/kural/1`.

## Release checklist

- [ ] CI green: types, lint, format, unit tests, data validation, build, Playwright (3 engines), Lighthouse, security workflow
- [ ] `docs/SOURCES.md` complete for any new data; `data/CHECKSUMS.txt` unchanged, or a dated DECISIONS.md entry with the new hash
- [ ] Lighthouse report attached to the release (CI artifact)
- [ ] Security headers verified on the deployed URL (`curl -I`, step 5)

## Rollback

- **Vercel**: Deployments → pick the last good deployment → _Promote to Production_ (instant).
- **Service worker kill-switch**: if a bad release left a broken service worker in visitors' browsers, deploy with `public/sw-kill.json` set to `{ "kill": true }`. On their next navigation (checked at most hourly) the worker deletes all Kuralagam caches and unregisters itself. Set it back to `false` in the following release.
- **Git**: `git revert <sha>` and push; never force-push `main`.

## Regenerating headers

`pnpm headers` rewrites `vercel.json` and `public/_headers` from `scripts/lib/headers.ts`; a unit test fails if they drift.

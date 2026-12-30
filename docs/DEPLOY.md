# Deploy

Kuralagam is a static export (`out/`). It needs **no environment variables and no secrets** to build or run. Production is `main`; every pull request gets a preview.

## Live setup (since 2026-12-20)

- Repository: https://github.com/iKrinc/kuralagam (public). Every push to `main` deploys to production; every pull request gets a preview.
- Site: https://kuralagam.vercel.app (Vercel project `kuralagam`). Settings come from `vercel.json`; no environment variables are needed.
- Check the headers after a deploy:
  ```bash
  curl -sI https://kuralagam.vercel.app/kural/1 | grep -iE "content-security|strict-transport|x-content-type|referrer|permissions|cross-origin"
  ```

## Moving to kuralagam.app (needs the owner)

1. Buy `kuralagam.app` (available on 2026-11-02; `.com` was taken) at any registrar, then add `kuralagam.app` and `www.kuralagam.app` in Vercel → Project → Settings → Domains.
2. Set the DNS records Vercel shows at the registrar. `.app` works only over HTTPS, which Vercel provisions.
3. Once the domain opens the site, change `SITE_URL` in `src/lib/site.ts` to `https://kuralagam.app` and push. Canonical links, the sitemap, share previews and image cards all follow it. Do not change it earlier: links would point at a site that does not exist.

Optional: add `SNYK_TOKEN` as a GitHub Actions secret to enable the Snyk job in `security.yml`.

## Cloudflare Pages / Netlify (alternative)

Build command `corepack enable pnpm && pnpm install --frozen-lockfile && pnpm build`, output directory `out`. Headers come from `out/_headers` (generated from the same source as `vercel.json`). Both serve `kural/1.html` at `/kural/1`.

## Release checklist

- [ ] CI green: types, lint, format, unit tests, data validation, build, Playwright (3 engines), Lighthouse, security workflow
- [ ] `docs/SOURCES.md` complete for any new data; `data/CHECKSUMS.txt` unchanged, or a dated DECISIONS.md entry with the new hash
- [ ] Lighthouse report attached to the release (CI artifact)
- [ ] Security headers verified on the deployed URL (`curl -I`, step 5)

## Rollback

- **Vercel**: Deployments → pick the last good deployment → _Promote to Production_ (instant).
- **Service worker kill-switch**: if a bad release left a broken service worker in visitors' browsers, deploy with `public/sw-kill.json` set to `{ "kill": true }`. Each page checks that file before it registers the worker: with the switch on it removes the worker and all Kuralagam caches, and the worker refuses to install again. The worker also checks by itself, at most hourly. Set it back to `false` in the following release.
- **Git**: `git revert <sha>` and push; never force-push `main`.

## Regenerating headers

`pnpm headers` rewrites `vercel.json` and `public/_headers` from `scripts/lib/headers.ts`; a unit test fails if they drift.

# Deployment

## Current workflow (verified 21 Dec 2026)

1. The owner commits and pushes to `main` on `github.com/slon3studio/Slon3Studio_website`.
2. **Cloudflare Pages** builds automatically. Until 21 Dec 2026 there was no build command and
   the repository root was published as-is; from now on the build command below copies only the
   site into `dist/` (dev files, `README.md`, `archive/` and dotfiles are left out).
3. The new version is live on `https://slon3studio.si` within a minute or two.

**Rule: nobody but the owner deploys.** Claude never runs `git commit`, `git push`, or anything
in the Cloudflare dashboard. Every deploy needs the owner's explicit approval.

## Pre-deploy checklist

- [ ] `cd tests && npm test` passes
- [ ] EN and SL both changed; `?v=` bumped if CSS/JS changed
- [ ] `sitemap.xml` updated for new/removed pages
- [ ] No file above 25 MiB (Cloudflare Pages limit)
- [ ] Redirect stubs under `pages/` and `apps/` untouched
- [ ] `PROMO` in `script.js` set as intended (dates!)
- [ ] `git status` shows only intended files (no `Photos/`, `PromoPhotos/`, `advertizment/`)

## Rollback

Cloudflare dashboard → Workers & Pages → the project → **Deployments** → pick the previous
deployment → **Rollback**. Or revert the commit and push.

## Keeping docs and tests off the live site

`CLAUDE.md`, `docs/` and `tests/` are versioned in git. Cloudflare Pages must run this build
step so that only the website is published:

| Setting (Workers & Pages → project → Settings → Build) | Value |
|---|---|
| Framework preset | None |
| Build command | see below |
| Build output directory | `dist` |
| Root directory | *(empty)* |

```
mkdir -p dist && tar --exclude=./dist --exclude=./.git --exclude=./docs --exclude=./tests --exclude=./CLAUDE.md --exclude=./README.md --exclude=./archive --exclude=./.gitignore --exclude=./.gitattributes -cf - . | tar -xf - -C dist
```

Verified on 21 Dec 2026 on a copy of the repository: `dist/` contains exactly the 202 site
files (HTML, assets, redirect stubs, `404.html`, `CNAME`, `sitemap.xml`, `robots.txt`) and none of
`docs/`, `tests/`, `CLAUDE.md`, `README.md`, `archive/` or dotfiles.

**Order matters**: change the build settings first, then push. After the deploy, check that
`https://slon3studio.si/docs/TESTING.md` and `/CLAUDE.md` return 404 and the home page,
`/services` and `/pages/PayDay/SupportPage` still work. Files deployed earlier stay reachable on
old preview URLs, so never commit secrets.

`tests/` has its own `package.json`; there is none at the root, so Cloudflare does not install
any dependencies. `tests/.gitignore` keeps `node_modules/`, reports, screenshots, test results
and the local certificate out of git. If a new top-level dev folder is added, add an
`--exclude=./<folder>` to the build command.

## Proposed Cloudflare Pages config files (NOT applied)

These are production changes and need approval. Both files go in the repository root.

`_headers` (security headers that a `<meta>` CSP cannot set, plus noindex on the pages.dev copy):

```
/*
  Strict-Transport-Security: max-age=31536000
  X-Frame-Options: DENY
  Content-Security-Policy: frame-ancestors 'none'
  Permissions-Policy: camera=(), microphone=(), geolocation=(), interest-cohort=()

https://:project.pages.dev/*
  X-Robots-Tag: noindex
```

Start HSTS with a short `max-age` (e.g. 300) and raise it after checking `www` and all
subdomains (`rotera.slon3studio.si` is on Vercel) work over HTTPS; do not add `includeSubDomains`
or `preload` until then.

`_redirects` (real HTTP 301s instead of meta-refresh stubs; keep the stub files as a fallback):

```
/pages/:app/SupportPage      /projects/:app/SupportPage    301
/pages/:app/PrivacyPolicy    /projects/:app/PrivacyPolicy  301
/apps/*                      /projects/:splat              301
```

(Excerpt. The full list must cover all 89 stubs, e.g. `/pages/about_us → /about`,
`/pages/projects → /projects/`, and the `/sl/` variants; generate it from the stubs' meta-refresh
targets rather than by hand.)

Cloudflare's redirects docs indicate redirects are followed even when a file exists at the same
path, so the stubs would then no longer be reached on the live site; this was **not verified**
here. Test on a preview deployment first, especially the App Store support and privacy URLs.
Sources: <https://developers.cloudflare.com/pages/configuration/redirects/>,
<https://developers.cloudflare.com/pages/configuration/headers/>.

`www.slon3studio.si` currently returns 200 with the same content. Redirect it to the apex with a
Cloudflare **Redirect Rule** (dashboard → the zone → Rules) or Bulk Redirects; `_redirects`
cannot match on host names.

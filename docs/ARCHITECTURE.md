# Architecture

Verified 21 December 2026 by reading the repository and checking the live site with read-only
requests.

## Summary

- **Static site**: hand-written HTML, one stylesheet (`style.css`, ~74 KB / 4,136 lines), one
  script (`script.js`, ~26 KB / 634 lines). No framework, no bundler, no package manager in the
  deployed site.
- **Hosting**: **Cloudflare Pages**, deployed from the `main` branch of
  `github.com/slon3studio/Slon3Studio_website`. The whole repository root is published
  (no build command, output directory = root). Custom domain `slon3studio.si` (file `CNAME` is a
  leftover from GitHub Pages and harmless; keep it).
  - Evidence: `server: cloudflare`, `cf-ray`, Pages default headers
    (`access-control-allow-origin: *`, `x-content-type-options`, `referrer-policy`),
    `/about.html` → 308 → `/about`, commit `a17851f` ("…za Cloudflare Pages (25 MiB omejitev)").
  - `slon3studio-website.pages.dev` also serves the site (probably this project's Pages domain).
  - Cloudflare **Email Address Obfuscation** is on: live HTML has `/cdn-cgi/l/email-protection`
    links and `email-decode.min.js` injected. It decodes correctly (checked in Chromium and WebKit).
  - The old README text and older notes still say "GitHub Pages"; that is outdated.
- **Third parties** (all allowed in each page's CSP `<meta>`):
  - Fonts are self-hosted since 21 Dec 2026 (`assets/fonts/`, no Google origins in the CSP any more).
  - **Formspree** for the quote form (`xrpqqvjq`) and newsletter (`myewwaov`); empty id → `mailto:`.
  - **GoatCounter** (`slon3studio.goatcounter.com`, `count.v5.js` with SRI): cookie-free stats,
    events `quote-sent-<package>` and `newsletter-signup`.
  - **iTunes Lookup API** (`itunes.apple.com/lookup`) to refresh App Store ratings on app pages.
- **No server code**, no cookies, no database. Search Console verification meta on `/`.

## Request flow (Cloudflare Pages behaviour)

| Request | Result |
|---|---|
| `/services` | `services.html` (200) |
| `/services.html` | 308 → `/services` |
| `/projects/PayDay` | 308 → `/projects/PayDay/` |
| `/projects/PayDay/` | `projects/PayDay/index.html` |
| `/pages/PayDay/SupportPage` | stub page (200, `noindex`, canonical to new URL) → meta refresh + `assets/redirect.js` → `/projects/PayDay/SupportPage` (keeps `?query` and `#hash`) |
| unknown path | `404.html` with status 404 |
| `http://` | 301 → `https://` |
| `www.slon3studio.si` | **200, same content** (canonical points to apex; no redirect) |

## Page inventory

- 53 indexable pages (all listed in `sitemap.xml`): 32 EN + 21 SL. Plus `404.html`.
- 89 redirect stubs under `pages/`, `apps/`, `sl/pages/`, `sl/apps/` (URL history:
  `/pages/…` → `/apps/…` (24 Nov 2026) → `/projects/…` (25 Nov 2026)).
- Page types: Home, Services, 5 Plan pages, Projects list, 5 App pages, 5 Story pages,
  5 Support + 5 Privacy (+ Rotera Terms), News, About, Contact.

## Front-end structure

Every page repeats the same skeleton (there are no includes):

```
<head>  CSP meta · referrer · title · description · canonical · hreflang · OG/Twitter · icons
        font preloads · style.css?v=N · (home: JSON-LD Organization + WebSite)
<body>  header.site-header > .brand + button.nav-toggle + nav.site-nav (7 links + CTA + lang)
        main > section.page-hero / section.section …
        footer.site-footer (brand, 3 columns, wordmark)
        script.js?v=N · GoatCounter
```

`script.js` modules (all vanilla, run on every page, each guarded by a selector check):

| Block | What it does |
|---|---|
| Config | `STUDIO_EMAIL`, `FORMSPREE`, `LANG` from `<html lang>`, `PROMO {active, percent, until}` |
| Promo | Rewrites `.amount[data-price]` to struck/new price, adds `.promo-badge`, unhides `.promo-kicker`, adds `.promo-note`; turns itself off after `PROMO.until` |
| Local links | On `file:`/localhost adds `.html` to relative links (Pages serves clean URLs) |
| Menu | ☰ toggle, `aria-expanded`, closes on link click / Escape |
| Reveal | IntersectionObserver adds `.visible` to `.reveal` |
| Quote form | `?package=` preselect, chips, Formspree POST (JSON) or `mailto:` fallback, status/error, GoatCounter event |
| Newsletter | Same pattern |
| Ratings | Fetches App Store rating/count, falls back to shipped numbers |
| Gallery + lightbox | Arrows, keyboard, focus trap, swipe |
| Filters | Projects (status/platform) and News (`news#App`) |
| Mac download | `?download` on Mouse Controller opens the Mac App Store on Macs |
| Finder | 3-question package recommender on the home page |
| Count-up, pointer light | Trust numbers; card highlight on hover devices |

## Localisation

- English at the root, Slovenian under `/sl/` with **identical paths**. `<html lang>` drives
  JS texts. Header switch `SL`/`EN` links to the twin; Support/Privacy/Terms are EN only and
  their switch goes to the SL app page.
- hreflang `en`, `sl`, `x-default` (= EN) on every page that has a twin; SL pages have
  `og:locale sl_SI`, EN pages have no `og:locale`.
- No automatic language detection or redirect.

## Security model

- CSP as `<meta>` on every page (no inline scripts or style attributes allowed), referrer
  policy meta, SRI on GoatCounter. Redirect stubs use a minimal CSP.
- HTTP headers are Cloudflare Pages defaults only: no HSTS, no `frame-ancestors`
  (cannot be set by `<meta>`), no `Permissions-Policy`. Pages supports a `_headers` file to add
  them (see `docs/DEPLOYMENT.md`, `docs/TECHNICAL_DEBT.md`).
- DNS (from earlier notes): Resend DKIM/CNAME records for sending mail (Rotera), no MX, DMARC
  `p=none`, `rotera.slon3studio.si` on Vercel.

## Development tooling (not deployed)

- `tests/`: own `package.json` with `@playwright/test`, `@axe-core/playwright`, `lighthouse`
  (dev dependencies only), `server.mjs` (HTTPS static server mimicking Pages), specs, scripts.
  Kept in a sub-folder so Cloudflare Pages never sees a root `package.json`.
- `docs/`: this documentation.
- Both, plus `CLAUDE.md`, are versioned in git but **not deployed**: Cloudflare Pages runs a
  build command that copies only the site into `dist/` (see `docs/DEPLOYMENT.md`).

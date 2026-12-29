# CLAUDE.md: slon3studio website

Static marketing and portfolio site for **slon3studio**, a one-person web and app studio from
Slovenia. Main offer: websites and mobile apps for small businesses (Services). The studio's own
apps (Mouse Controller, PayDay, Rotera, Slippy, Tačka) are the portfolio and also host their
App Store support and privacy pages. Live: <https://slon3studio.si>.

Deeper docs live in `docs/` (start with `docs/ARCHITECTURE.md` and `docs/DESIGN_SYSTEM.md`).

## Non-negotiable rules

- **Never commit, push or deploy.** The owner commits and pushes. Give git commands as ONE line
  joined with `&&`. Pushing `main` deploys to production (Cloudflare Pages) immediately.
- **Never delete or rename** anything under `pages/` or `apps/`: they are redirect stubs, and the
  App Store links to `/pages/<App>/SupportPage` and `/pages/<App>/PrivacyPolicy`.
- **Never submit real forms** (Formspree) or trigger analytics (GoatCounter) from tests or scripts.
- **No framework, no build step, no runtime dependencies** without a verified reason and the
  owner's OK. Plain HTML + one `style.css` + one `script.js`.
- **Every page change is made in both languages**: English at `/…`, Slovenian twin at `/sl/…`.
  Support / Privacy / Terms pages are English only (by design).
- **Preserve the brand**: black and blue since v53 (ink `#111113`, elephant blue `#0a5bd6`, no yellow), Archivo + Inter,
  the "3 + elephant" logo, white canvas (since the Dec 2026 redesign). No new colours, fonts or visual styles without approval.
- **Don't change production HTML/CSS/JS/images without the owner's approval** for that change.
- Owner communicates in **Slovenian**; write code comments and technical docs in **English**.

## Stack and layout

| Path | What it is |
|---|---|
| `index.html`, `services.html`, `news.html`, `about.html`, `contact.html`, `404.html` | Top-level EN pages (served without `.html`) |
| `plans/<landing\|website\|app\|custom\|care>.html` | One page per service package |
| `projects/index.html`, `projects/<App>/{index,story,SupportPage,PrivacyPolicy[,TermsOfUse]}.html` | Portfolio + app pages |
| `sl/…` | Slovenian twin of every page above (no SL Support/Privacy/Terms) |
| `pages/…`, `apps/…`, `sl/pages/…`, `sl/apps/…` | **Redirect stubs** (meta refresh + `assets/redirect.js`). Keep. |
| `style.css` | All styles (~3.4k lines, one block per component, no override layers; see `docs/DESIGN_SYSTEM.md`) |
| `script.js` | All behaviour: promo, forms, menu, reveal, gallery/lightbox, filters, finder, ratings |
| `assets/` | Logos (SVG), app icons, `promo/<App>/N.jpg` screenshots, `video/`, OG images |
| `sitemap.xml`, `robots.txt`, `CNAME`, `favicon.ico` | Keep `CNAME`. Regenerate sitemap when pages change. |
| `tests/` | **Dev-only** Playwright + axe + Lighthouse tooling (own `package.json`) |
| `docs/` | **Dev-only** documentation and audits |
| *(build)* | Cloudflare copies the site into `dist/` without `docs/`, `tests/`, `CLAUDE.md`, `README.md`, `archive/`, dotfiles (`docs/DEPLOYMENT.md`). A new top-level dev folder needs an `--exclude` there. |
| `advertizment/`, `Photos/`, `PromoPhotos/` | Owner's material, never deployed, don't touch |

## Local preview

```bash
cd tests && npm install && npm run serve
```

Opens `https://127.0.0.1:4173/` (self-signed certificate, accept it once). The server mimics
Cloudflare Pages: clean URLs, folder redirects, `404.html`. On localhost `script.js` rewrites
links to `.html`, which the server also accepts. `python3 -m http.server` still works for a
quick look but clean URLs (`/services`) then 404 when typed directly.

## Tests

```bash
cd tests
npm test            # Chromium + WebKit, desktop + phone (functional, links, SEO, a11y)
npm run test:quick  # Chromium desktop only
npm run test:visual # responsive sweep, 8 widths, screenshots -> tests/screenshots/
npm run seo         # static SEO report -> tests/reports/seo.md
npm run lighthouse -- https://slon3studio.si   # lab audit of the live site
```

See `docs/TESTING.md`. Firefox is configured but does not launch on this Mac (macOS 27).

## Conventions

**HTML**
- Relative links without `.html` (`services`, `../projects/`); only `404.html` uses root-absolute links.
- Every page: `lang`, CSP `<meta>`, referrer meta, `<title>` "Page | slon3studio", description,
  canonical (live URL), hreflang `en`/`sl`/`x-default` (pages that have a twin), OG + Twitter tags,
  favicon links, the shared header/nav and footer, `script.js?v=N` and the GoatCounter tag.
- **No inline `<script>` code and no `style=""` attributes** (CSP forbids them). Use helper classes
  (`pt-*`, `mt-*`, `r-0`/`r-5`) or add a class to `style.css`.
- One `h1` per page; don't skip heading levels inside `<main>`.
- Images: `width`/`height` always, `loading="lazy"` below the fold, meaningful `alt` (empty `alt=""`
  only for decorative images next to a text label).
- A new external service must be added to the CSP on **every** page.
- After editing `style.css` or `script.js`, bump `?v=` on all pages (sed across EN + SL).

**CSS**
- Use the tokens in `:root` (`--ink`, `--blue`, `--blue-bright`, `--hair`, `--radius`, `--display`, …).
  Reuse existing components (`.btn*`, `.package`, `.app-card`, `.post`, `.cta-band`, `.eyebrow`).
- Add new rules next to the component they change, not as another override layer at the end.
  Avoid `!important`. Breakpoints in use: 1080 (nav menu), 960, 860, 720, 620 px.
- Respect `prefers-reduced-motion` for anything that moves.

**JavaScript**
- Vanilla, no libraries, progressive enhancement: pages must make sense without JS.
- Config at the top of `script.js`: `FORMSPREE` ids, `PROMO {active, percent, until}`.
- Texts in both languages via the `T` object and `LANG` (from `<html lang>`).

## Content rules (from the owner)

- Never invent reviews, ratings, clients or features. App text follows each app's latest
  *released* version (WhatsNew files in the app folders on the Desktop).
- Don't imply apps are App Store only: PayDay is on App Store **and** Google Play.
- Prices live in several places (services, home, plans, finder, contact `<option>`s, SL twins);
  change them everywhere. VAT note: not charged under Art. 94(1) ZDDV-1.
- Clients never have to prepare anything ("You provide" is always optional).

## Definition of done

1. Change made in EN **and** SL; no new inline JS/CSS; `?v=` bumped if CSS/JS changed.
2. `cd tests && npm test` passes (or new failures are explained to the owner).
3. Checked at 375 px and 1440 px (`npm run test:visual` for layout changes) with reduced motion.
4. `sitemap.xml` updated if pages were added/removed; `npm run seo` shows no new issues.
5. No new dependency in the deployed site; nothing committed or deployed by Claude.
6. Owner gets a short Slovenian summary and a one-line `&&` git command to commit.

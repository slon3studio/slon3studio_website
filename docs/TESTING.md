# Testing

All tooling lives in `tests/` with its own `package.json` (dev dependencies only:
`@playwright/test`, `@axe-core/playwright`, `lighthouse`). Nothing in `tests/` is loaded by the
website.

## Commands

| Command (inside `tests/`) | What it runs | Time (M-series Mac) |
|---|---|---|
| `npm test` | Functional suite on Chromium + WebKit, desktop (1440×900) + phones (Pixel 7, iPhone 13) | ~1.5 min |
| `npm run test:quick` | Same, Chromium desktop only | ~15 s |
| `npm run test:all` | Adds Firefox | – |
| `npm run test:a11y` | axe checks only | ~15 s |
| `npm run test:visual` | Responsive sweep, Chromium, 8 widths × 14 pages, screenshots | ~20 s |
| `npm run test:visual:all` | Same on Chromium + WebKit + Firefox | – |
| `npm run seo` | Static SEO report → `reports/seo.md`, `reports/seo.json` | 1 s |
| `npm run lighthouse` | Lighthouse (mobile + desktop) on 5 key pages of the local server | ~1 min |
| `npm run lighthouse -- https://slon3studio.si` | Same against the live site (read-only page loads) | ~1.5 min |
| `npm run report` | Opens the last HTML test report | – |
| `LIVE_LINKS=1 npx playwright test links --project=chromium-desktop` | Also checks external links (read-only GET) | ~30 s |

## Test server

`tests/server.mjs` serves the repo over HTTPS like Cloudflare Pages: clean URLs, 308 for
folders without a trailing slash, `404.html` with status 404, and it hides `tests/`, `docs/`,
`advertizment/`, `Photos/`, `PromoPhotos/` and dotfiles. Playwright starts it automatically.

## Safety guards

- Every test context blocks GoatCounter (no fake visits) and Formspree. Form submissions are
  answered **inside the browser** with a fake response, so nothing is ever sent.
- Lighthouse blocks the same hosts with `blockedUrlPatterns`.

## Specs

| File | Covers |
|---|---|
| `pages.spec.ts` | Every sitemap page: 200, `lang`, title, one h1, header/footer, no broken images, no failed local requests, no console/JS errors, no horizontal overflow; 404 page; sitemap completeness |
| `links.spec.ts` | Raw-HTML internal links, assets, OG images, `#anchors`, redirect-stub targets; writes `reports/external-links.json` |
| `navigation.spec.ts` | Desktop nav, current item, SL labels, clicking every item, mobile menu (open/close/Escape/tap), 44 px toggle, tablet breakpoint, Tab stops in header |
| `language.spec.ts` | Every EN page has an SL twin, switch targets, canonical, reciprocal hreflang, click-through |
| `contact-form.spec.ts` | Required fields, invalid email, labels, honeypot, `?package=`, chips, success and error paths (intercepted), newsletter |
| `interactions.spec.ts` | Package finder, projects and news filters, gallery + lightbox keyboard, promo on/off by date, store links per app, CTA names/hrefs, reduced motion |
| `a11y.spec.ts` | axe (WCAG 2.0–2.2 A/AA + best practice) on 19 pages, focus ring on every Tab stop; known issues baseline in `KNOWN` |
| `responsive.spec.ts` | 8 widths: overflow, overlaps (fail) + clipped text, < 24 px targets, tiny text, distorted/oversized images (report); screenshots |

## Outputs (all git-ignored inside `tests/`)

- `tests/reports/html/` Playwright report, `tests/reports/a11y/`, `tests/reports/responsive/`,
  `tests/reports/lighthouse/<target>/`, `tests/reports/seo.*`, `tests/reports/external-links.json`
- `tests/screenshots/<engine>/<width>/<page>.jpg` (full page, JPEG q72)

## Results on 21 December 2026

| Suite | Result |
|---|---|
| Chromium desktop + mobile | 277 passed, 68 skipped (run-once checks), 0 failed |
| WebKit desktop + mobile | Passed (full `npm test` on 21 Dec 2026: 448 passed, 201 skipped, 0 failed across Chromium + WebKit) |
| Firefox | **Could not run**: Playwright Firefox 1589 exits with "Could not find profile folder" on macOS 27.0.1 (also outside the sandbox). Re-try after `npm i -D @playwright/test@latest && npm run browsers`. |
| Responsive (Chromium + WebKit) | 236 passed: no horizontal scrolling and no overlapping controls at any width |
| axe | Passing with 3 documented known issues (see `ACCESSIBILITY_AUDIT.md`) |

## Keeping the baseline honest

`a11y.spec.ts` tolerates only the exact rule + element pairs in `KNOWN`. When an issue is
fixed, delete its entry so it cannot come back unnoticed.

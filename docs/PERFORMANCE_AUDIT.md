# Performance audit

Date: 21 December 2026.

**What kind of numbers these are.** All figures are **lab measurements**: Lighthouse 13.9
run locally (`npm run lighthouse -- https://slon3studio.si`) against the **live** site, with
Lighthouse's default throttling (mobile: simulated slow 4G + 4× CPU slowdown; desktop preset).
Analytics and form hosts were blocked. They are one run per page, so expect ±5 points of noise.
**Real-user (field) data was not available**: the site is likely too small for Chrome UX Report
data, and no RUM is installed. Sizes and file facts come from the repository.

## Lab results (live site)

| Page | Form | Perf | LCP | CLS | TBT | Transfer |
|---|---|---|---|---|---|---|
| `/` | mobile | 97 | 1.6 s | 0.096 | 0 ms | 205 KiB |
| `/services` | mobile | 99 | 1.5 s | 0.063 | 0 ms | 200 KiB |
| `/projects/PayDay/` | mobile | **90** | **3.6 s** | 0.017 | 0 ms | **1,068 KiB** |
| `/contact` | mobile | 99 | 1.5 s | 0.012 | 0 ms | 203 KiB |
| `/sl/` | mobile | 96 | 2.5 s | 0.081 | 0 ms | 237 KiB |
| `/` | desktop | 100 | 0.6 s | 0.038 | 0 ms | 280 KiB |
| `/services` | desktop | 100 | 0.4 s | 0.019 | 0 ms | 204 KiB |
| `/projects/PayDay/` | desktop | 99 | 0.9 s | 0 | 0 ms | 1,068 KiB |
| `/contact` | desktop | 100 | 0.4 s | 0.004 | 0 ms | 203 KiB |
| `/sl/` | desktop | 100 | 0.7 s | 0.051 | 0 ms | 312 KiB |

Interaction responsiveness: TBT is 0 ms everywhere (INP cannot be measured in the lab; with
~26 KB of event-driven vanilla JS and no long tasks it is very unlikely to be a problem).

Overall: **fast**. The site is small, has no framework, CSS 74 KB raw (Brotli on the wire),
JS 26 KB, and Cloudflare serves everything with Brotli. Three things are worth fixing.

## Findings

### PERF-01 Medium: Screenshot images are much larger than they are shown

- **Where**: all app pages (`assets/promo/<App>/N.jpg`, 804×1748 JPEG, 70–180 KB each; e.g.
  PayDay 864 KB for 7 shots, Rotera 1.1 MB for 8). Shown at ~217–223 CSS px wide.
- **Measured**: PayDay page 1,068 KiB total; Lighthouse "Improve image delivery" estimates
  **639 KiB (mobile) / 791 KiB (desktop)** savings; mobile LCP 3.6 s on that page.
- **Fix**: Export each screenshot at 440 px and 660 px wide in AVIF/WebP (keep the 804 px JPEG
  for the lightbox), and use
  `<img src="…/1-440.webp" srcset="…/1-440.webp 440w, …/1-660.webp 660w" sizes="(max-width: 720px) 60vw, 224px">`.
  Load the full 804 px JPEG only in the lightbox (it already reads `currentSrc`; it would need
  a `data-full` attribute).
- **Complexity**: Medium (asset pipeline + markup on 10 pages).

### PERF-02 Medium: Render-blocking Google Fonts

- **Where**: every page. `fonts.googleapis.com` CSS (Archivo 600/700/800/900 + Inter
  400/500/600/700), then font files from `fonts.gstatic.com`: two extra origins before text
  renders with the right font.
- **Measured**: Lighthouse render-blocking estimate **~730 ms (mobile) / ~210 ms (desktop)**
  (an estimate, it includes `style.css` too).
- **Fix**: Self-host two variable WOFF2 files (Archivo, Inter; Latin + Latin Extended subsets
  for č š ž), `@font-face` in `style.css` with `font-display: swap`, `<link rel="preload">` for
  the two files, and remove both Google origins from the CSP. Only weights 400–800 appear to be
  used; 900 is used by the footer wordmark only.
- **Complexity**: Low–Medium.

### PERF-03 Medium: Layout shift from the promo injected by JavaScript

- **Where**: home EN/SL (mobile CLS **0.096** and **0.081**, close to the 0.1 "good" limit), and
  package prices everywhere while `PROMO` is active.
- **Cause**: `.promo-kicker` ships with `hidden` and is shown by `script.js` after load, pushing
  the hero heading down; prices are rewritten from "€290" to "~~€290~~ €145" and badges are
  inserted. Font swap adds a little.
- **Fix**: Render the promo state in the HTML (or reserve the kicker's space with CSS) and let JS
  only *remove* it after `PROMO.until`. Self-hosted fonts (PERF-02) reduce swap shift.
- **Complexity**: Low.

### PERF-04 Low: Caching

- Cloudflare Pages sends `cache-control: public, max-age=0, must-revalidate` for HTML and
  `max-age=14400, must-revalidate` for assets. CSS/JS are versioned (`?v=`) and images partly
  (`?v=20261214`), so long-lived caching would be safe.
- **Fix** (optional, `_headers`): `/assets/*  Cache-Control: public, max-age=31536000, immutable`
  only if *every* asset URL is versioned; otherwise leave as is. **Complexity**: Low.

### PERF-05 Low: Small extras

- `script.js` is loaded without `defer` at the end of `<body>`; Lighthouse lists it as render
  blocking on two pages. Adding `defer` is safe (the script already runs after the DOM).
- Cloudflare's email-decode script is injected into every page (see SEO-11).
- Unused CSS ~10–14 KiB per page (old elephant animation, overridden layers); unminified
  CSS/JS ~6 KiB. Not worth a build step; clean up when refactoring (`TECHNICAL_DEBT.md`).
- App icons are 256 px PNGs shown at 48–72 px (5–6 KB for most, Rotera icon 48 KB).
- Unused tracked files (not downloaded by visitors): `assets/logo-mark.png` 291 KB,
  `logo-mark-light.png` 94 KB, `logo-192.png` 19 KB.
- Videos use `preload="none"` with a poster (good). `Rotera.mp4` is 13 MB; a 540 px re-encode
  like Mouse Controller's (3.3 MB) would help visitors who press play.

### What is already good

- No framework, tiny JS, zero long tasks, all images have dimensions (no image CLS),
  below-the-fold images are `loading="lazy"`, hero logo is an SVG with `fetchpriority="high"`,
  animations use `opacity`/`transform` only, reveal and count-up respect reduced motion.

# Development workflow

## Setup (once)

```bash
cd ~/Desktop/slon3studio_website/tests
npm install
npm run browsers     # downloads Playwright's Chromium, WebKit, Firefox (~400 MB, user cache)
```

## Preview

```bash
cd tests && npm run serve      # https://127.0.0.1:4173/
```

Self-signed certificate (created once in `tests/.cert/`); accept the browser warning. HTTPS is
needed because every page's CSP contains `upgrade-insecure-requests`, which makes Safari/WebKit
rewrite `http://127.0.0.1` asset URLs to `https://`. `HTTP=1 npm run serve` serves plain HTTP
(fine in Chrome).

## Making a change

1. Read `CLAUDE.md` and the relevant doc (`DESIGN_SYSTEM.md` for anything visual).
2. Edit the EN page and its `/sl/` twin. Shared header/footer changes touch all 54 pages:
   use a careful scripted replace and diff the result.
3. CSS: edit the component's existing rule; use tokens; no new override layer at the end.
4. JS: keep progressive enhancement; add EN + SL strings to `T`.
5. Bump cache-busting versions on every page when CSS/JS changed, e.g.

   ```bash
   grep -rl --include='*.html' 'style.css?v=46' . | xargs sed -i '' 's/style.css?v=46/style.css?v=47/g'
   ```

6. New page: add it to `sitemap.xml` (EN + SL), add canonical/hreflang/OG, link it from the
   nav or a parent page. Tests fail if a real page is missing from the sitemap.
7. Run `cd tests && npm test` and, for layout work, `npm run test:visual`.
8. Hand over to the owner with a one-line git command.

## Common tasks

| Task | Where |
|---|---|
| News post | Copy an `<article class="post">` in `news.html` and `sl/news.html`, new `id`, newest first |
| App update | App page + SL twin, screenshots in `assets/promo/<App>/N.jpg` (804×1748, q85, `?v=YYYYMMDD`), then `sh tests/scripts/promo-images.sh` for the gallery WebP copies (`N-440.webp`, `N-660.webp`) |
| Prices | `services.html`, `index.html`, `plans/*.html`, finder on home, `<option data-price>` in `contact.html`, all SL twins |
| Promo | `PROMO` in `script.js` (`active`, `percent`, `until`); per-package `data-promo` in HTML. While an offer runs, the home pill (`.promo-kicker`, without `hidden`) and the `.promo-note` under the titles of services and plan pages are in the HTML, so nothing shifts on load. When it ends: `PROMO.active = false`, add `hidden` back to the pill in `index.html` + `sl/index.html`, delete the `<p class="promo-note">` lines (12 pages). JS hides them meanwhile |
| Formspree ids | `FORMSPREE` in `script.js` **and** `action=""` of the forms in `contact.html`, `news.html` and their SL twins (used when JS is off) |
| Legal details | `.footer-legal` in the footer of every page (copyright + privacy link; s.p. name, address, registration and tax number not published yet, owner's decision 21 Dec 2026), plus the controller paragraph in `privacy.html` and `sl/privacy.html`. Draft new details as `[[SP_…]]`: a test fails while any are left |
| Fonts | Self-hosted in `assets/fonts/` (variable Archivo 500–900 + Inter 400–700, Latin + Latin Extended, OFL, see `LICENSE.md`): `@font-face` at the top of `style.css`, the two Latin files preloaded in every page's `<head>`. Metric-matched `"Archivo Fallback"` / `"Inter Fallback"` faces at the top of `style.css` stop the text from jumping when the fonts arrive (re-measure the ratios if the fonts change) |
| New third-party service | Add to CSP on every page |
| Video | `assets/video/<App>.mp4` (H.264, < 25 MiB Cloudflare limit) + poster, replace the `VIDEO SLOT` comment |

## Assets

- Keep files below Cloudflare Pages' 25 MiB per-file limit.
- Screenshots: the 804 px JPEG is the original and opens in the lightbox (`data-full`); the
  gallery shows 440/660 px WebP copies through `srcset` (`tests/scripts/promo-images.sh`, needs `cwebp`).
- Icons: 256 px PNG shown at 48–72 px. Logos are SVG.
- Raw material (`Photos/`, `PromoPhotos/`, `advertizment/`) stays out of git.

## Git

The owner commits. Claude prepares a single line, e.g.

```bash
cd ~/Desktop/slon3studio_website && git add <files> && git commit -m "Message" && git push
```

`CLAUDE.md`, `docs/` and `tests/` are committed; the Cloudflare build command leaves them out of
the deployed site. Never `git add -A` blindly: `Photos/`, `PromoPhotos/` and `Icon\r` are
untracked raw files that must not be committed (they would be published).

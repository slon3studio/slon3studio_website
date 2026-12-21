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
   grep -rl --include=*.html 'style.css?v=45' . | xargs sed -i '' 's/style.css?v=45/style.css?v=46/g'
   ```

6. New page: add it to `sitemap.xml` (EN + SL), add canonical/hreflang/OG, link it from the
   nav or a parent page. Tests fail if a real page is missing from the sitemap.
7. Run `cd tests && npm test` and, for layout work, `npm run test:visual`.
8. Hand over to the owner with a one-line git command.

## Common tasks

| Task | Where |
|---|---|
| News post | Copy an `<article class="post">` in `news.html` and `sl/news.html`, new `id`, newest first |
| App update | App page + SL twin, screenshots in `assets/promo/<App>/N.jpg` (804×1748, q85, `?v=YYYYMMDD`) |
| Prices | `services.html`, `index.html`, `plans/*.html`, finder on home, `<option data-price>` in `contact.html`, all SL twins |
| Promo | `PROMO` in `script.js` (`active`, `percent`, `until`); per-package `data-promo` in HTML |
| Formspree ids | `FORMSPREE` in `script.js` |
| New third-party service | Add to CSP on every page |
| Video | `assets/video/<App>.mp4` (H.264, < 25 MiB Cloudflare limit) + poster, replace the `VIDEO SLOT` comment |

## Assets

- Keep files below Cloudflare Pages' 25 MiB per-file limit.
- Screenshots: JPEG 804 px wide today. Recommended: also export 402 px WebP/AVIF and use
  `srcset` (see `PERFORMANCE_AUDIT.md`).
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

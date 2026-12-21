# Audit report: slon3studio.si (21 December 2026)

## Overall health: good

Fast (Lighthouse live: performance 90–100, SEO 100, best practices 100, accessibility 93–100),
no broken links or assets, no JS errors, no horizontal scrolling at 320–1920 px, clean
bilingual structure with reciprocal hreflang. **No critical issues found.** The biggest gaps
are trust/legal content and Slovenian-first search visibility, not code.

## Findings by priority

### High

| ID | Page/file | Problem | Impact | Fix | Complexity |
|---|---|---|---|---|---|
| H1 | All pages, contact form | No privacy notice for the website itself (form data goes to Formspree, stats to GoatCounter) and no business identity (s.p. name, address, registration/tax number) | Likely legal requirement (GDPR Art. 13; Slovenian e-commerce law); lowers trust. Verify with an accountant | Privacy page EN/SL + legal line in footer | Low–Medium (owner content) |
| H2 | Home, services, about | No client proof: no testimonials or case studies, no founder name/photo, Gmail address, "we" for a one-person studio | Small-business buyers hire people they can see; weakest point for conversion | Founder section with photo, first client case study when available, domain email (needs MX) | Medium |
| H3 | `/`, `/sl/`, titles | English is default; titles brand-first, SL lacks "izdelava spletnih strani" (SEO-01/02) | Weaker Slovenian rankings and first impression | Keyword titles/descriptions now; decide on SL-first later | Low / High |
| H4 | Deployment | Repo root is deployed; any committed doc/test becomes public (TD-01) | Accidental publication | Cloudflare build step to `dist/` (DEPLOYMENT.md), set before the next push | Low |

### Medium
SEO-03 structured data · SEO-04 `www` and `pages.dev` duplicates · SEO-05 meta-refresh stubs ·
SEO-06 thin descriptions · PERF-01 screenshots ~640–790 KiB oversized (PayDay mobile LCP 3.6 s) ·
PERF-02 Google Fonts render blocking (~730 ms est.) · PERF-03 promo CLS 0.096 on mobile home ·
A11Y-01 links distinguished by colour only · TD-04 layered CSS · TD-05 form without `action`
(GET with personal data without JS) · TD-06 no security headers (`_headers`) ·
TD-07 promo ends 31 Dec 2026, update ads the same day.

### Low
See `SEO_AUDIT.md`, `ACCESSIBILITY_AUDIT.md` (A11Y-02…10), `RESPONSIVE_AUDIT.md` (RESP-01…05),
`PERFORMANCE_AUDIT.md` (PERF-04/05), `TECHNICAL_DEBT.md`.

## Marketing and conversion

Strengths: clear headline ("Websites and apps for small businesses"), visible prices, fixed
price promise, single consistent CTA "Get a quote", package finder, honest real App Store
ratings, own apps as proof of skill, store badges at the top of app pages.

Opportunities (in order of expected effect):
1. Trust: founder face and name, client case study/testimonial, business details, domain email,
   stated reply time ("reply within 1 working day") next to the form.
2. Slovenian-first acquisition (SEO-01) and Google Business Profile linked from the site.
3. App pages as case studies: add "Want an app like this? → Mobile app package" block on each
   app page (none today) and on story pages.
4. App downloads: Apple Smart App Banner (`<meta name="apple-itunes-app" content="app-id=…">`)
   on app pages, large per-app share images, keyword titles.
5. Trust strip: show the rating count with the 5.0 (based on 6 ratings) to stay credible.
6. Plan for January: what replaces the −50 % offer.

## Files created (dev-only, versioned, excluded from the deployed site by the build step)

`CLAUDE.md`, `docs/` (PROJECT, ARCHITECTURE, DESIGN_SYSTEM, DEVELOPMENT, TESTING, DEPLOYMENT,
SEO_AUDIT, PERFORMANCE_AUDIT, ACCESSIBILITY_AUDIT, RESPONSIVE_AUDIT, TECHNICAL_DEBT,
AUDIT_REPORT), `tests/` (Playwright + axe + Lighthouse, HTTPS dev server, 8 specs, SEO and
Lighthouse scripts). No production file was changed.

## Not done yet

`docs/ROADMAP.md`; Firefox (engine does not start
on macOS 27); Google indexing status (no Search Console access).

# Technical SEO audit

Date: 21 December 2026. Method: static analysis of all 54 local HTML files
(`npm run seo` → `tests/reports/seo.md`), Playwright checks of canonical/hreflang on every
sitemap page, Lighthouse SEO category, and read-only requests to the live site.

**Indexability vs indexing.** Everything below is about whether pages *can* be crawled and
indexed. Whether Google *has* indexed them was **not verified**: there was no access to Google
Search Console in this audit. The site has a Search Console verification tag on `/`; check
*Indexing → Pages* there to confirm.

## What is already good

- All 53 sitemap URLs return 200 on the live site; the live `sitemap.xml` and `robots.txt`
  match the repository. `robots.txt` allows everything and points to the sitemap.
- Every real page is in the sitemap and no redirect stub is (automated test).
- One `<title>`, one meta description, one `h1`, a self-referencing canonical on the live
  domain, and `lang` on every page.
- hreflang `en` / `sl` / `x-default` present and **reciprocal** on every page that has a twin
  (automated test across all 53 pages). Support/Privacy/Terms are EN-only and correctly omit SL.
- Clean URLs; `.html` variants 308-redirect to them; `http` → `https` 301.
- Unknown URLs return a real **404** status with a branded bilingual page.
- 89 old URLs (`/pages/…`, `/apps/…`) are stubs with `noindex` + canonical to the new URL.
- Open Graph + Twitter tags on every page; 1200×630 social images for EN and SL.
- JSON-LD `Organization` + `WebSite` on both home pages (`sameAs` Instagram, GitHub).
- All `<img>` have `alt` and `width`/`height`. News posts use `<time datetime>`.
- Lighthouse SEO score 100 on all tested pages (mobile and desktop, live site).
- Internal linking is strong: header + footer link every section and every app; plans are
  linked from services, home and the finder.

## Findings (prioritised)

### SEO-01 High: English is the default for a Slovenian small-business offer

- **Where**: `/` (EN) vs `/sl/`; `x-default` = EN; titles and descriptions.
- **Problem**: The main customers are small businesses in Slovenia searching in Slovenian
  ("izdelava spletnih strani", "spletna stran za podjetje", "izdelava aplikacij"). The root URL,
  `x-default`, the Organization JSON-LD and most inbound links point to English. The SL home
  title is "slon3studio | Spletne strani in aplikacije za mala podjetja" and does not contain
  the most common search phrase ("izdelava spletnih strani").
- **Impact**: Weaker ranking for Slovenian queries; Slovenian visitors land on English first.
- **Fix**: Owner decision. Options: (a) keep EN at the root but put the core Slovenian phrases in
  SL titles/descriptions/h1 and make the Slovenian version the one promoted on Instagram, Google
  Business Profile and ads; (b) longer term, make Slovenian the root and move English to `/en/`
  (bigger change: URLs, hreflang, sitemap, redirects).
- **Complexity**: (a) Low, (b) High.

### SEO-02 High: Titles are brand-first and keyword-poor

- **Where**: 19 pages with titles under 25 characters, e.g. "PayDay | slon3studio",
  "Contact | slon3studio", "Projects | slon3studio". EN and SL app pages have **identical
  titles** ("PayDay | slon3studio" on both).
- **Impact**: Search results show little about what the page offers; app pages don't target
  "shift tracker", "tip tracker", "dog walker app Slovenia", etc.
- **Fix**: Pattern "What it is, for whom | slon3studio", 50–60 characters, localised. Examples:
  - `PayDay: shift, tips and pay tracker for iPhone and Android | slon3studio`
  - `PayDay: beleženje izmen, napitnin in plače | slon3studio`
  - `Contact and free quote for a website or app | slon3studio`
  - `Izdelava spletnih strani in aplikacij za mala podjetja | slon3studio` (SL home)
- **Complexity**: Low.

### SEO-03 Medium: Structured data only on the home page

- **Where**: everything except `/` and `/sl/`.
- **Fix**:
  - App pages: `MobileApplication` (name, operatingSystem, applicationCategory, offers price 0,
    `aggregateRating` only with the real App Store numbers, `downloadUrl`/`installUrl` store links).
  - Services and plan pages: `Service` with `provider` → `#org`, `areaServed: SI`, `Offer` with
    the real starting price in EUR.
  - All inner pages: `BreadcrumbList`.
  - Home: consider `ProfessionalService` (a `LocalBusiness` subtype) once a business address
    is published (see marketing H1).
- **Impact**: Eligibility for richer results (app ratings, breadcrumbs), clearer entity signals.
- **Complexity**: Medium (must be kept in sync with prices and ratings).

### SEO-04 Medium: Duplicate hosts

- **Where**: `https://www.slon3studio.si/` returns **200** with the same HTML (no redirect);
  `https://slon3studio-website.pages.dev/` also serves the site without `X-Robots-Tag: noindex`.
- **Mitigation already in place**: canonical tags point to `https://slon3studio.si/…`.
- **Fix**: Redirect Rule `www` → apex (301), and `_headers` rule
  `https://:project.pages.dev/*  X-Robots-Tag: noindex` (see `DEPLOYMENT.md`).
- **Complexity**: Low (dashboard + one file; needs approval).

### SEO-05 Medium: Old URLs use meta refresh instead of HTTP redirects

- **Where**: 89 stubs under `pages/`, `apps/`, `sl/pages/`, `sl/apps/`.
- **Problem**: Crawlers get a 200 page with `noindex` and a 0-second refresh. Google treats
  instant meta refresh roughly like a redirect, but a 301 is cleaner, faster and works without
  HTML parsing.
- **Fix**: `_redirects` with 301s (keep the stub files as a fallback). Test the App Store support
  and privacy URLs on a preview deployment. **Complexity**: Low–Medium.

### SEO-06 Medium: Thin meta descriptions on support/legal and contact pages

- **Where**: 18 descriptions under 70 characters, e.g. "Get help with PayDay." (21),
  "PayDay privacy policy." (22), "Contact slon3studio or start a new app project." (47).
- **Fix**: 120–155 characters with the concrete benefit or content. Also update the contact
  description: it still says "start a new app project" although the offer is websites + apps.
- **Complexity**: Low.

### SEO-07 Low: Social previews of app pages are small

- **Where**: app and story pages use the 256 px app icon as `og:image` with `twitter:card=summary`.
- **Fix**: One 1200×630 OG image per app (EN/SL), `summary_large_image`. **Complexity**: Low–Medium.

### SEO-08 Low: `og:locale` missing on English pages

- **Where**: all EN pages (SL pages have `sl_SI`).
- **Fix**: `og:locale = en_GB` (or `en_US`) and `og:locale:alternate` on both versions.
  **Complexity**: Low.

### SEO-09 Low: Heading order

- **Where**: `/services`, `/sl/services`, `/projects/`, `/sl/projects/`: `h1` → `h3` (package and
  app cards) with no `h2`. Footer column titles are `h3` on every page.
- **Fix**: Add a (visually styled) `h2` section heading before the cards, or make card titles
  `h2`; footer titles could be `h2` styled small or plain `<p>`. **Complexity**: Low.

### SEO-10 Low: Non-site files are public

- `README.md` (Slovenian dev notes), `.gitignore`, `.gitattributes`, `CNAME`,
  `archive/old-logo/…svg` are served publicly (200). Harmless today but can be indexed.
- **Fix**: Option B build step in `DEPLOYMENT.md`. **Complexity**: Low.

### SEO-11 Low: Cloudflare email obfuscation

- Crawlers and no-JS visitors see `[email protected]` instead of the address in the footer and
  "Email us" links (they decode with JS). The address is public anyway.
- **Fix**: Consider turning off *Scrape Shield → Email Address Obfuscation* for this zone.
  **Complexity**: Low.

## Product page discoverability

- Each app has a dedicated, crawlable page with features, screenshots (with alt text),
  requirements, ratings, a story page and store badges; good foundation.
- Missing for discovery: keyword titles (SEO-02), `MobileApplication` schema (SEO-03), large
  social cards (SEO-07), Apple Smart App Banner (`<meta name="apple-itunes-app">`, see marketing),
  and cross-links from app pages to the related service ("Want an app like this?").

## Recommended order

SEO-02 + SEO-06 (copy only) → SEO-01 (decision) → SEO-04 → SEO-03 → SEO-05 → the rest.

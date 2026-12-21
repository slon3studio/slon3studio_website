# Accessibility audit (WCAG 2.2 AA)

Date: 21 December 2026. Method: axe-core 4.14 via Playwright 1.66 on 19 pages (desktop and phone,
reduced motion, all reveal sections visible), Lighthouse accessibility category, keyboard
walk-through of the home page, automated focus-ring check, manual code review.
Automated tools find only part of real-world barriers; a screen-reader pass with VoiceOver on
iPhone and Mac is still recommended.

**Overall: good.** Lighthouse accessibility 93–100. No critical axe violations. Semantic
structure, labels, focus styles and reduced-motion support are solid.

## What is already good

- Landmarks (`header`, `nav`, `main`, `footer`), one `h1` per page, `lang` on every page and on
  the SL/EN switch.
- Visible focus ring (`2px solid #0a5bd6`, offset 3 px) on every Tab stop of the home page
  (automated check).
- Form fields all have visible `<label>`s, `autocomplete`, correct `type`/`inputmode`;
  status messages use `role="status"` + `aria-live`; honeypot is hidden from screen readers.
- Toggle buttons use `aria-pressed` (finder, filters, feature chips); menu button has
  `aria-expanded` and an accessible name; menu closes on Escape.
- Lightbox: `role="dialog"`, `aria-modal`, focus moved in and trapped, Escape closes, focus
  returns to the thumbnail; screenshots have descriptive `alt`.
- `prefers-reduced-motion` turns off reveal, smooth scroll, logo/lightbox animation and the
  count-up.
- Text contrast passes everywhere except the decorative footer wordmark (A11Y-05).
- No horizontal scrolling at 320 px (WCAG 1.4.10 Reflow), tested in Chromium and WebKit.

## Findings

| ID | Priority | WCAG | Where | Problem | Fix | Complexity |
|---|---|---|---|---|---|---|
| A11Y-01 | Medium | 1.4.1 Use of Color (A) | Contact, app pages, support/privacy (10 pages) | Links inside sentences are blue without underline; contrast with surrounding text is 1.06–1.84:1 (needs 3:1 or a non-colour cue) | `main p a, main li a { text-decoration: underline; text-decoration-thickness: 1px; }` (keep buttons/cards as they are) | Low |
| A11Y-02 | Low | 2.5.3 Label in Name (A) | Language switch on every page | Visible text "SL" / "EN", accessible name "Slovenščina" / "English" | `aria-label="SL – Slovenščina"` or remove `aria-label` and keep `title` + `lang` | Low |
| A11Y-03 | Low | 1.3.1 (best practice) | Services, Projects, home packages; footer | Heading levels skip (`h1` → `h3`); footer column titles are `h3` | See SEO-09 | Low |
| A11Y-04 | Low | best practice | Pages with a second `<nav>` (app sub-nav, footer) | Header `<nav>` has no `aria-label`, so landmarks aren't unique | `aria-label="Main"` / `"Glavni meni"` on `.site-nav` | Low |
| A11Y-05 | Low | 1.4.3 (false positive) | Footer | Giant faint "slon3studio" wordmark fails contrast (1.09:1) | It is `aria-hidden` decoration; acceptable. Optionally render it as an SVG/`::after` so tools skip it | Low |
| A11Y-06 | Low | 2.4.1 Bypass Blocks (A) | All pages | No "Skip to content" link; landmarks satisfy the criterion, but keyboard users still tab through ~9 header links | Add a visually hidden skip link that appears on focus | Low |
| A11Y-07 | Low | 4.1.2 / best practice | Sub-pages (app pages, plans) | `aria-current="page"` is set on the parent section link ("Projects", "Services") although it is not the current page | Use `aria-current="true"` on parent sections | Low |
| A11Y-08 | Low | 2.5.8 Target Size (AA) | Text links like "All projects →", news "PayDay" tags, promo kicker | 19–22 px tall (< 24 px). Most pass through the spacing exception (no neighbouring target within 24 px) | Add `padding-block: 4px` to `.card-link`, `.post-app` | Low |
| A11Y-09 | Low | 1.4.4 / legibility | Eyebrows (11.5 px), status pill (10.9 px), promo badge (11.2 px) | Very small uppercase text, readable but tiring on phones | 12–12.5 px minimum | Low |
| A11Y-10 | Low | 3.3.x | Contact form | Errors use the browser's default validation bubbles; status text is announced, but there is no inline error per field | Optional: custom inline messages with `aria-describedby` | Medium |
| A11Y-11 | Info | – | Without JavaScript | The quote form has no `action`, so without JS it submits to itself via GET and puts the name, email and message in the URL | `method="post" action="https://formspree.io/f/xrpqqvjq"` as a fallback (also a privacy fix) | Low |

The automated suite (`tests/specs/a11y.spec.ts`) fails on any new serious/critical axe issue;
A11Y-01, -02 and -05 are the only tolerated ones (`KNOWN` list).

## Manual checks still recommended

- VoiceOver (iPhone): menu, finder, lightbox, form submission feedback.
- 200 % browser zoom on desktop and iOS Dynamic Type ("Larger Text").
- Windows High Contrast / forced colours: dark cards rely on background colour; check the
  featured package and care plan remain readable.

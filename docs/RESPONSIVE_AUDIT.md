# Responsive and visual audit

Date: 21 December 2026. Method: `tests/specs/responsive.spec.ts` on 14 key pages at 320, 375,
390, 430, 768, 1024, 1440 and 1920 px (Chromium all widths, WebKit 375/768/1440 screenshots and
all-width layout checks), reduced motion, all reveal sections shown, lazy images loaded.
Plus functional tests on Pixel 7 and iPhone 13 emulation, and visual review of the screenshots.
Firefox could not be launched on this Mac (see `TESTING.md`).

Screenshots: `tests/screenshots/<engine>/<width>/<page>.jpg` (full page) and `menu-open.jpg`.
Layout data per page and width: `tests/reports/responsive/<engine>/`.

## Automated results

| Check | Chromium | WebKit |
|---|---|---|
| Horizontal scrolling (any width, any page) | none | none |
| Overlapping controls (header, button rows) | none | none |
| Elements running off-screen | none | none |
| Clipped text | none (only the intentionally visually-hidden newsletter label) | same |
| Distorted images (aspect ratio) | none | none |
| Open mobile menu fits, no overflow (320–1024 px) | yes | yes |
| Targets under 24 px | ~45 text links, 19–22 px tall (see A11Y-08) | same |
| Text under 12 px | eyebrows, footer titles, pills, promo badge (11–11.8 px) | same |

WebKit and Chromium render the same layouts; only line breaks differ by a word in places.

## Visual review

What works well:
- Typography scales smoothly with `clamp()`; the hero heading never breaks badly at 320 px.
- Package cards: 4 → 2 → 1 columns; promo badges sit cleanly on the card edge.
- The phone menu is a clean full-width list with a black pill for the current page, yellow
  CTA and the SL switch; 44×44 toggle.
- Footer columns collapse to 2 + 1 on phones and the large wordmark is hidden there.
- Screenshot strips scroll sideways with snap; the lightbox works with swipe and keys.

Findings:

| ID | Priority | Where | Observation | Suggestion | Complexity |
|---|---|---|---|---|---|
| RESP-01 | Low | Home, phones | The hero logo sits under the buttons and takes ~350 px, so the trust strip and packages start ~1.5 screens down | Optional: smaller logo (e.g. 60 % width) on ≤ 430 px | Low |
| RESP-02 | Low | Mobile menu, 768–1024 px | At tablet widths the menu is a full-width vertical list over the page with no backdrop; content shows below it | Optional: right-aligned panel or a subtle backdrop; or show the desktop nav from ~960 px with fewer items | Low–Medium |
| RESP-03 | Low | Home, 320 px | Promo kicker wraps to two mono lines with the arrow alone at the right edge | Shorter mobile text or hide the arrow < 400 px | Low |
| RESP-04 | Low | Packages (all widths) | "Custom app" card shows "Custom quote" in the price style right under the title, so it reads as two headings | Smaller "Custom quote" label (there is already a rule for it; make it visibly different) | Low |
| RESP-05 | Low | All pages, phones | Section padding 64 px + reveal offset feels long on 320–375 px screens | Optional 48 px on ≤ 400 px | Low |
| RESP-06 | Info | App pages | Screenshot strip shows 1.6 phones on a 390 px screen, which signals "swipe"; fine | – | – |

No overlapping elements, clipped text, broken animations or incorrectly cropped images were
found. Animations were checked with reduced motion (final states); normal-motion reveal
animations were exercised by the functional tests.

## Consistency between pages

- Header, footer, buttons, cards and eyebrows are identical on all pages (same markup).
- Radii vary more than they need to (10–30 px, see `DESIGN_SYSTEM.md` DS-1).
- Contact page "work" card (30 px radius, yellow wash) is the only card in that style.
- Support/Privacy pages use the document layout (`.doc`), consistent across apps.

# Design system

The December 2026 redesign (`style.css?v=48`). `style.css` is one file in one order: tokens, base,
header, buttons, then one block per component in the order they appear on the pages, then motion
and utilities. There are no override layers at the end: change a component where it is defined.
The previous design (v47) is in git history.

## 1. Idea

A quiet white canvas, large confident type, few boxes. The brand carries one strong accent:
**the yellow tile**, the square the logo sits on. Yellow means "this is the one" and is used only for

- the main call to action (`.nav-cta`, `.btn-yellow`),
- where you are: a 3 px bar under the current header link and app tab, a small square in the phone menu,
- the 10 px tile before a label (`.eyebrow`, `.fr-label`, `.promo-note`),
- the numbers of a real sequence (`.steps`, `.quote-steps`),
- prices and checks on the one dark package card.

The elephant's blue stays in the logo, links, focus rings and check marks. Dark ink surfaces are
limited to the featured package, the package finder result, the lightbox and the footer.

Owner decisions that still apply: logo shown alone (no frame, device or mock-up), no heavy yellow,
no childish or "bubble" styling, soft-rectangle buttons (12 px), no animated elephant.

## 2. Tokens (`:root`)

| Token | Value | Use |
|---|---|---|
| `--paper` | `#ffffff` | Page background, cards, inputs. Also `theme-color`. |
| `--stone` / `--stone-2` | `#f4f4f2` / `#ebebe8` | Soft panels (care plan, CTA band, story teaser, newsletter, reviews), hover fills |
| `--ink` / `--ink-hover` | `#111113` / `#2b2b31` | Text, primary buttons, dark surfaces |
| `--text-2` | `#3b3b41` | Body copy in sections, list text |
| `--muted` | `#5c5c64` | Secondary text (6.6:1 on white) |
| `--hair` / `--hair-strong` | ink at 9 % / 17 % | Dividers, card borders / control borders |
| `--yellow` / `--yellow-deep` | `#fdd303` / `#ecc400` | The tile (see above) / its hover |
| `--blue` / `--blue-soft` | `#0a5bd6` / 8 % | Links, focus, checks / focus halo, form status |
| `--green` | `#1d9a54` | "Live" dot on status pills |
| `--red` | `#d92d4b` | Errors |
| `--on-dark`, `-2`, `-3`, `--on-dark-hair` | white, 72 %, 52 %, 12 % | Text and lines on ink |
| `--r-xs`, `--r-sm`, `--r`, `--r-lg` | 6, 12, 20, 28 px | Badges; buttons, inputs; small panels; large panels and cards. Chips are pills. |
| `--max`, `--gutter` | 1200 px, 20–40 px | Container |
| `--header-h` | 72 px (64 px ≤ 720) | Sticky header |
| `--section` | 40–64 px | Section padding on each side |

## 3. Type

Archivo (display, 700–800) and Inter (text, 400–650), self-hosted variable WOFF2 with metric-matched
Arial fallbacks (unchanged from v47). No monospace and no all-caps labels anywhere.

| Role | Size | Notes |
|---|---|---|
| Home h1 | `clamp(2.75rem, 1.1rem + 5.7vw, 6.25rem)` | 800, −0.042em, line-height .95, max 11ch |
| Page h1 | `clamp(2.5rem, 1.25rem + 4.6vw, 5rem)` | 800, −0.045em |
| App h1 | `clamp(2.3rem, 1.4rem + 3.6vw, 4.25rem)` | Beside the app icon |
| Section h2 (`.section-head`, `.proj-text`) | `clamp(2rem, 1.25rem + 2.9vw, 3.25rem)` | 800, −0.038em |
| Default h2 | `clamp(1.75rem, 1.2rem + 1.8vw, 2.6rem)` | Content blocks, posts and docs go smaller |
| h3 | 1.25 rem | 750, −0.02em |
| Body | 17 px / 1.6 | Lead text 17–20 px in `--text-2` |
| Small | 13–15 px | Nothing below 12 px (tests check this) |

h1 and h2 get `word-spacing: .04em` to offset the tight tracking. Numbers in prices, stats and
dates use tabular figures.

## 4. Layout

- Left-aligned throughout. Container 1200 px.
- Breakpoints: 1080 (header menu), 960, 860 (main stack point), 720, 620, 520, 360.
- Home: hero (copy + logo mark; on phones the mark sits small above the headline), trust strip of
  four numbers split by hairlines, packages, finder, how it works + why us, own projects, CTA band.
- Inner pages: `.page-hero` (eyebrow, h1, lead, promo note) then sections.
- App pages: icon beside eyebrow and name (CSS grid with `display: contents` on the text wrapper,
  no extra markup), description, store buttons in **one row**, then the page tabs as an underlined
  tab bar. Content blocks are separated by hairlines. Story pages put each heading in a left column
  on desktop.
- News: each post is a row, app and date on the left, the update on the right.

## 5. Components

**Buttons** `.btn` + `.btn-primary` (ink), `.btn-ghost` (white, outlined), `.btn-yellow`, `.btn-ghost-light`
(on ink). 48 px tall, radius 12, no arrows in labels, press shrinks to 98 %. Inside the light
`.cta-band` the light-ghost variant renders as a normal ghost.

**Store buttons** `.store-badge`: 56 px, ink, Apple/Play/globe icon, small line + store name. The web
app (inside `.app-actions-row`) is the same size, white with an ink outline. Phones: two columns,
web app full width underneath; one column at ≤ 360 px or when there is a single store.

**Packages** `.packages`: one panel split by 1 px hairlines (grid gap on a hairline background), 4 → 2
→ 1 columns. `.is-featured` is the ink column with yellow price, checks and button. Promo badge top
right. `.app-plans` (5 plans) turns into a price list (name | price, members | yearly) ≤ 960 px.
"Custom quote" prices render smaller (`:has()`).

**Status pill** stone pill, green dot for `.live`; yellow on the featured package.

**Finder** bordered panel, option buttons (ink when pressed), ink result panel.

**Lists** `.post-points`, `.feature-grid`, `.hero-ticks` use a blue check mark (CSS borders).
`.feature-grid` is 3 → 2 → 1 columns with hairlines. `.why-list` is a 2 × 2 grid.

**Steps** numbered on small yellow tiles; hairlines between steps.

**FAQ** `details` rows with a plus that turns into a minus.

**App cards** (projects) bordered 28 px radius cards, hover border + shadow. Top right: `.store-marks`, a stacked list of dark marks with the store logo (App Store, Mac App Store, Google Play), in `projects/index.html` and the SL twin.

**Forms** fields 50 px, radius 12, blue focus border with a soft halo; chips are pills; the quote
form sits in a white panel with a soft shadow.

**Header** frosted white, links in `--muted`, current link ink with the yellow bar. Below 1080 px a
full-height sheet with large Archivo links, a full-width yellow CTA and the language switch. The
☰ is an inline SVG whose lines turn into an ✕. The page does not scroll behind the open menu.

**Footer** ink, four columns (2 on tablets), and the name `slon3studio` very large at 6 % white on
the bottom edge.

## 6. Motion

- One orchestrated moment: the logo mark on the home hero settles in (0.9 s, rise + slight turn).
- Response to actions only: menu sheet fades in, menu icon morphs, FAQ plus rotates, button press,
  hover colour changes. No fade-in on scroll (`.reveal` stays in the HTML for script.js but has no
  visual effect), no pointer light on cards, no hover lift.
- `prefers-reduced-motion: reduce` switches animations and transitions off and smooth scrolling off.

## 7. Logo usage

| File | Use |
|---|---|
| `assets/logo.svg` | Square logo on yellow: header brand (38 px, 34 px on phones, corners rounded 22.5 % like an app icon), favicon |
| `assets/logo-mark.svg` | Transparent mark, dark 3: home hero and About |
| `assets/logo-mark-light.svg` | Transparent mark, white 3: footer |
| `assets/logo-32.png`, `apple-touch-icon.png`, `/favicon.ico` | Icons |
| `assets/og-en.png`, `og-sl.png` | Social cards (still the v47 look; see B-3) |

## Part B: open suggestions (need the owner's approval)

| # | Suggestion | Why |
|---|---|---|
| B-1 | App pages: show the first screenshot beside the hero on desktop | Fills the empty right side and shows the product straight away |
| B-2 | Links in running text are underlined now; footer links only on hover. Underline them always if the owner wants | WCAG 1.4.1 |
| B-3 | New OG images (1200 × 630) in the white style, one per app | Shared links still show the old look |
| B-4 | Shorter phone layout for the four packages (horizontal swipe) | The stacked packages are long on phones |

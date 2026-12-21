# Design system

Documented from the live implementation (`style.css?v=45`, December 2026). Values marked
*computed* were measured in Chromium with `getComputedStyle` at 1440 px and 390 px, so they
reflect the final result of all CSS layers, not just the first declaration.

Part A is **what exists today** and is the rule. Part B lists **suggested improvements** that
need the owner's approval before anyone implements them.

---

## Part A: Existing design rules

### 1. Brand character

- Calm, mature, "premium craft" look: warm off-white canvas, ink-black type, hairline borders,
  yellow and blue used sparingly as accents. Owner explicitly rejected: childish or "bubble"
  styling, heavy yellow, sound-wave/peanut easter eggs, mock-ups around the logo.
- The **elephant** is the identity: the logo is a bold black **3** with a blue elephant head
  whose trunk curls (`slon` = elephant in Slovenian). The logo is shown on its own, without
  frames, circles or devices around it.

### 2. Colour

All in `:root` (`style.css` top, plus later layers).

| Token | Value | Use |
|---|---|---|
| `--bg` | `#faf9f5` | Page background (warm off-white). Also `theme-color`. |
| `--bg-soft` | `#f2f0e8` | Soft panels, screenshot placeholders |
| `--card` | `#ffffff` | Cards, inputs on cards, nav toggle |
| `--text` / `--ink` | `#111113` | Body text, headings, dark surfaces (featured card, care plan, CTA band, footer, current nav item) |
| `--ink-2` | `#1c1c20` | Secondary dark surface |
| `--text-2` | `#3b3b41` | Lead paragraphs, form labels |
| `--muted` | `#66666e` | Secondary text, eyebrows, nav links (5.5:1 on `--bg`) |
| `--yellow` | `#fdd303` | Brand yellow: "Get a quote" nav button, `.btn-yellow` on dark, prices on dark cards, selection |
| `--yellow-deep` | `#e9bf00` | Yellow hover/shadow tint |
| `--yellow-soft` | `rgba(253,211,3,.22)` | Soft yellow wash |
| `--blue` | `#0a5bd6` | Links, focus ring, list dots, step numbers, stat units |
| `--blue-bright` | `#0293f4` | Pointer light on cards (7 % alpha) |
| `--grad-blue` | `135deg #00a8ff → #0a7be8 → #0447c2` | Elephant gradient (surfaces) |
| `--grad-blue-text` | `100deg #0b74e8 → #0447c2` | `.accent` gradient text in the hero h1 |
| `--red` | `#d92d4b` | Errors only |
| `--hair` | `rgba(17,17,19,.08)` | Hairline borders and dividers (default border) |
| `--hair-strong` | `rgba(17,17,19,.14)` | Hover borders, ghost buttons |
| `--border` / `--border-strong` | `.08` / `.16` ink alpha | Older border tokens (still used by forms, cards) |

Logo colours (from the SVG trace): yellow tile `#fcd303`, elephant gradient
`#00adfe → #007ae4 → #0047ca`.

Dark surfaces: text `#fff`, secondary `rgba(255,255,255,.72)`, footer body `rgba(255,255,255,.6)`,
footer column titles `rgba(255,255,255,.45)`, dividers `rgba(255,255,255,.1)`.

### 3. Typography

| Role | Family | Size (desktop → phone, *computed*) | Weight | Letter-spacing | Line-height |
|---|---|---|---|---|---|
| Body | Inter | 17 px → 16 px | 400 | normal | 1.65 |
| Hero h1 | Archivo | 73.6 → 41 px (`clamp(2.4rem, 6vw, 4.2rem)` → later 4.6rem on page heroes) | 700 | −0.05em | 1.0 |
| Page-hero h1 | Archivo | 73.6 → 41.6 px (`clamp(2.6rem,5.4vw,4.6rem)`) | 700 | −0.045em | 1.02 |
| Section h2 | Archivo | 49.6 → 32 px (`clamp(2rem,3.6vw,3.1rem)`) | 700 | −0.04em | 1.04 |
| h3 (cards) | Archivo | 20.8 px | 700 | −0.015em | 1.08 |
| Lead | Inter | 19.2 → 17.6 px | 400 | normal | 1.65, colour `--text-2` |
| Eyebrow | Inter | 11.5 px, uppercase | 650 | 0.16em | colour `--muted`, 22 px rule before, mono numerals `<i>01</i>` |
| Nav link | Inter | 14.7 px | 550 (current 600, CTA 700) | normal | |
| Button | Inter | 16 px | 600 | −0.01em | 1.2 |
| Stat number | Archivo | 51 → 35 px | 700 | −0.045em, tabular numerals | 1 |
| Mono details | `ui-monospace, "SF Mono", Menlo, Consolas` (`--mono`) | 11–12.5 px | 600 | 0.02–0.14em | step numbers, footer titles, promo kicker, lang switch |

Fonts are self-hosted variable WOFF2 files (`assets/fonts/`): Archivo 500–900 and Inter 400–700,
Latin + Latin Extended, `font-display: swap`, with metric-matched Arial fallbacks so nothing
jumps when they load. In-between weights (550, 650, 750) now render as set.
`h1–h3` use `text-wrap: balance`.

### 4. Spacing and layout

- **Container**: `max-width: 1240px` (`--max`), side padding 28 px desktop, 18 px phones.
- **Sections**: `.section { padding: 96px 0 }` desktop, 64 px on phones; page heroes
  104/56 px desktop, 64/36 px ≤ 720 px. Section intro `.section-head` max 720 px, 44 px below.
- **Header**: sticky, 72 px tall (`--header-h`, 64 px on phones), frosted
  `rgba(250,249,245,.72)` + `blur(16px)`, hairline bottom border, safe-area padding.
- **Grids**: packages 4 columns (gap 18 px) → 2 (≤ 1080) → 1 (≤ 860); trust strip 4 → 2 (≤ 860);
  footer 4 columns (1.6/1/1/1.2 fr) → 2 (≤ 960); two-column sections collapse ≤ 860.
- Common gaps: 10, 12, 14, 24, 32, 44, 48 px.

### 5. Breakpoints

| Width | What changes |
|---|---|
| ≤ 1080 px | Header nav collapses into the ☰ menu (7 items + CTA + lang switch) |
| ≤ 960 px | Footer becomes 2 columns |
| ≤ 860 px | Main tablet layout: two-column blocks stack, trust strip 2×2, sticky plan summary becomes static |
| ≤ 720 px | Phone layout: smaller paddings, page-hero spacing, single-column cards |
| ≤ 620 px | Small phone tweaks |
| `(hover: none)` | No hover lift; gallery arrows hidden (swipe instead) |

### 6. Radius, borders, shadows

| Element | Radius (*computed*) |
|---|---|
| Cards (`.package`, `.app-card`, `.post`, `.proj`) | 16 px (`--radius`) |
| Small cards / inputs | 12 px (`--radius-sm`, inputs 12 px) |
| Buttons (`.btn`, nav CTA) | 12 px ("soft rectangles", owner's choice) |
| Finder options `.fq-opt` | 10 px |
| Nav links (incl. current) | 999 px pill |
| Chips (`.pick-chip`, `.filter-chip`) | 999 px pill |
| Store badges | 14 px |
| Screenshots | 18 px |
| CTA band | 20 px |
| Contact "work" card | 30 px |
| Promo badge / kicker tag | 6 px |

Borders: 1 px `--hair` on every card (`!important` in the premium layer), featured card border
`--ink`. Shadows are almost flat: cards `0 1px 2px rgba(17,17,19,.03)`; hover
`0 24px 48px -28px rgba(17,17,19,.28)`; large dark surfaces `--shadow-lg`.

### 7. Components

**Buttons** (`.btn` + variant): padding 14×24, radius 12, weight 600, hover `translateY(-2px)`.
- `.btn-primary`: ink background, white text (main action on light backgrounds).
- `.btn-ghost`: translucent white, `--hair-strong` border (secondary action).
- `.btn-yellow`: brand yellow, ink text (main action **on dark** surfaces and in the footer).
- `.btn-ghost-light`: white text, 30 % white border (secondary on dark).
- Header CTA `.nav-cta`: yellow, ink text, hover inverts to ink/yellow.
- Store badges `.store-badge` (App Store, Mac App Store, Google Play with the coloured Play logo).

**Navigation**: brand (logo SVG 40 px + wordmark) left; links right. Current page = **black pill**
with white text (`aria-current="page"`, also on the parent section for sub-pages). CTA "Get a
quote / Pridobi ponudbo" in yellow. Language switch `SL` / `EN` in mono. ≤ 1080 px: 44×44
toggle, menu closes on link tap and on Escape.

**Cards**
- `.package`: white, 28 px padding, `.package-top` (h3 + optional `.status-pill`), price
  (`.price-from` + `.amount[data-price][data-promo]`), `.package-best`, bullet list, button.
  `.package.is-featured` = ink card with yellow price ("Most popular").
- `.care-plan`: full-width dark strip with yellow price.
- `.app-card`, `.proj` (compact app row with 48 px icon), `.post` (news), `.story-teaser`
  (dark "Behind the app" card).
- Pointer light: cards get a 420 px radial highlight that follows the mouse (`--mx/--my`,
  hover devices only).

**Lists**: feature lists and "why" lists are hairline-separated rows with a small blue dot;
steps use mono `01–04` numerals in blue on hairlines (no boxes).

**Trust strip**: 4 big numbers with hairline dividers, count up once on view (skipped with
reduced motion).

**Package finder** (`.finder`): three button groups (`aria-pressed`) on the left, dark result
card on the right with yellow CTA.

**Forms** (`.form`): labels above fields (14.4 px, 600, `--text-2`), inputs 13×15 px padding,
radius 12, `--bg` fill, `--border-strong`; selects; feature chips (`.pick-chip`, toggle
`aria-pressed`); honeypot `.hp`; status line `.form-status` (`.is-error`).

**Gallery + lightbox**: horizontal snap strip `.shots` with arrow buttons on hover, dark
lightbox with counter, keyboard (←/→/Esc), focus trap and swipe.

**Footer**: ink background, light logo, short pitch + yellow CTA, columns Studio / Projects /
Contact with mono titles, huge faint `slon3studio` wordmark (hidden on phones).

**Promo** (when `PROMO.active` and before `PROMO.until`): struck-through old price + new price,
`.promo-badge` (ink, mono, 6 px radius) on cards, `.promo-kicker` line above the home h1,
`.promo-note` under page titles.

### 8. Motion

- Easing `--ease: cubic-bezier(.2,.7,.2,1)`.
- Reveal on scroll: `.reveal` opacity 0 + `translateY(18px)` → visible, 0.7 s, IntersectionObserver
  threshold 0.12, once.
- Hover: buttons lift 2 px (0.2 s); cards lift/shadow (0.3 s); brand logo rotates −6° (0.3 s).
- Count-up numbers 1.1 s ease-out cubic. Lightbox fade 0.2 s.
- `prefers-reduced-motion: reduce`: reveal shown immediately, smooth scrolling off, logo and
  lightbox animations off, count-up skipped. Every new animation must do the same.
- The animated elephant (trunk raise) is **switched off** by the owner (25 Nov 2026); the code
  is archived outside the repo (`~/Desktop/slon3studio-logo-poses/`). Don't re-enable without asking.

### 9. Logo usage

| File | Use |
|---|---|
| `assets/logo.svg` | Square app-icon style logo on yellow `#fcd303`: header brand, favicon |
| `assets/logo-mark.svg` | Transparent mark, dark 3: home hero and About (`.logo-stage`) |
| `assets/logo-mark-light.svg` | Transparent mark, white 3: dark footer |
| `assets/logo-32.png`, `apple-touch-icon.png`, `/favicon.ico` | Icons |
| `assets/logo-512.png` | JSON-LD logo; `logo-256.png` README |
| `assets/og-en.png`, `og-sl.png` | 1200×630 social cards |

Rules (owner decisions): never recolour, outline or put the logo in a frame/device; show it
alone with generous space around it. The source of truth is
`~/Desktop/slon3studio-logo-yellow-gradient-512.png` (light-blue gradient version).

### 10. Elephant brand elements

- The elephant appears only as the logo (header, hero, About, footer, OG images). Copy carries
  it through "Slon is Slovenian for elephant" on About.
- Brand gradient blue is reused for links, dots, step numbers and the `.accent` headline word,
  so the elephant's colour threads through the page without extra illustrations.

### 11. Reusable visual patterns

- Light page hero with a fine 56 px grid masked from the top right (`.page-hero::before`).
- Numbered section eyebrows on the home page (`01 Services` … `05 Our own projects`).
- Light section → dark accent block (featured package, care plan, finder result, CTA band,
  story teaser) → dark footer.
- Mono micro-labels for technical details (numbers, tags, footer titles).

---

## Part B: Suggested improvements (not implemented, need approval)

| # | Suggestion | Why |
|---|---|---|
| DS-1 | Consolidate radii into a scale: 6 / 12 / 16 / 24 / pill. Today there are 10, 12, 14, 16, 18, 20, 22, 30 px. | Visual consistency, easier maintenance |
| DS-2 | Merge `--border`/`--border-strong` into `--hair`/`--hair-strong` | Two token sets for the same thing |
| DS-3 | Fold the four override layers at the end of `style.css` back into their components and drop dead rules (`.hero-art`, `.tap-hint`, `.boop`, elephant animation) | ~10–14 KiB unused CSS per page, `!important` × 23 |
| DS-4 | Underline links inside running text (keep colour) | WCAG 1.4.1 (see ACCESSIBILITY_AUDIT A11Y-01) |
| DS-5 | Raise the smallest labels (eyebrow 11.5 px, status pill 10.9 px) to 12–12.5 px | Legibility on phones |
| DS-6 | Self-host Archivo + Inter as two variable WOFF2 files (Latin + Latin Extended for č/š/ž) | Removes two third-party origins and ~700 ms render blocking on mobile |
| DS-7 | Per-app 1200×630 OG images in the same style as `og-en.png` | App pages share as small icons today |
| DS-8 | Replace the ☰ text glyph with an inline SVG icon | Consistent rendering across fonts |

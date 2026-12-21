# Project

## Purpose

slon3studio.si is the website of **slon3studio**, an independent one-developer studio from
Slovenia (part-time sole proprietorship, not a VAT payer). It has two jobs:

1. **Sell services** (main goal since 25 Nov 2026): websites and mobile apps for small
   businesses, with fixed packages, a quote form and a care plan.
2. **Show the studio's own apps** as proof of skill, and host each app's App Store support,
   privacy and terms pages (required by Apple and Google).

## Audiences

| Audience | Wants | Main pages |
|---|---|---|
| Small business owner in Slovenia (salon, restaurant, tradesperson, studio) | Price, timeline, trust, an easy way to ask | Home, Services, Plans, Contact (mostly in Slovenian) |
| App user | Download link, help, privacy | App pages, Support, Privacy |
| App Store / Google Play reviewers | Working support and privacy URLs | `/pages/<App>/SupportPage`, `/PrivacyPolicy` (redirect stubs) |

## Offer (as published, December 2026)

| Package | From | Promo (until 31 Dec 2026) | Timeline |
|---|---|---|---|
| Landing page | €290 | €145 | 1 week |
| Business website | €490 | €245 | 2 weeks |
| Mobile app (iOS + Android, React Native/Expo) | €1,490 | €745 | 6–10 weeks |
| Custom app | quote | – | 2–4 months |
| Care plan | €49 / month | no discount | – |

VAT note: "DDV ni obračunan na podlagi 1. odstavka 94. člena ZDDV-1". Payment 50 % at start,
50 % at launch. Clients get full source code; domain/hosting/store costs included until the
first renewal.

## Own apps

| App | Platforms | Store ids |
|---|---|---|
| Mouse Controller | iOS + Mac | App Store 6766896246, Mac App Store 6781235744 |
| PayDay | iOS + Android | App Store 6819828248, Google Play `com.slon3studio.payday` |
| Rotera | iOS + web app (rotera.slon3studio.si) | App Store 6821974105 |
| Slippy | iOS | App Store 6821976978 |
| Tačka | iOS | App Store 6823619182 |

App texts follow each app's latest **released** version; sources are the `WhatsNew/` files in
the app folders on the owner's Desktop.

## Brand

See `docs/DESIGN_SYSTEM.md`. Short version: warm off-white, ink black, signal yellow
`#fdd303`, blue elephant gradient, Archivo + Inter, the "3 + elephant" logo shown on its own.
Mature and calm; no childish effects.

## Owner working rules

- Communicates in Slovenian; technical docs in English.
- Claude never commits, pushes or deploys; the owner runs one `&&`-joined git line.
- Never invent reviews, ratings or client work.
- Every change in EN and SL.

## Related docs

`ARCHITECTURE.md` · `DESIGN_SYSTEM.md` · `DEVELOPMENT.md` · `TESTING.md` · `DEPLOYMENT.md` ·
audits (`AUDIT_REPORT.md` is the summary) · `TECHNICAL_DEBT.md` · `ROADMAP.md`.

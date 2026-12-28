---
paths:
  - "src/components/**"
  - "src/app/**"
  - "design/**"
---

# Checking against the design

Check every visual change in a browser (Playwright or Claude in Chrome) at **390, 834 and 1440 px**,
in both themes (emulate `prefers-color-scheme: dark` for the dark mockups).

The mockups are design-tool templates (`<x-dc>`, `<sc-if>`, `{{holes}}`) and cannot be opened directly. They are
exact copies of the design canvas's files (`design/mockups/TaborRok-Mobile.dc.html`, `Dark-TaborRok-Mobile.dc.html`):
never edit, rename or format them here, or the next sync (the `implement-design` skill) takes them for changed.
`pnpm mockups` renders them to `.design-preview/` and serves them at http://localhost:4174/mockups/
under our page names (`PAGES` in `scripts/render-mockups.py`)
(`<page>/light/mobile-390.html`, `tablet-834.html`, `desktop-1440.html`, and `<page>/dark/*-dark.html`; pages: `home`, `aktuality`, `archiv`, `detail`, `detail-zrusena`, `porad-bohosluzeb`, `kontakty`, `kalendar`, `petrklic`, `petrklic-archiv`, `fotogalerie`, `financni-podpora`, `financni-podpora-starsi`, `odkazy`, `kronika`, `vyuka-nabozenstvi`,
`aktivity`, `skupina-schola`, `skupina-chramovy-sbor`, `skupina-spolecenstvi-mladeze`, `skupina-katecheze`, `archiv-hledani` (Archiv aktualit while searching),
`tabor-o-taboru`, `tabor-vedouci`, `tabor-kontakt`, `tabor-rocniky`, `tabor-2027` (while it is hidden, build with
`CAMP_PREVIEW=1`), `betlemy`, `betlemy-pred-zahajenim`,
`betlemy-po-skonceni` (Betlémy during, before and after the exhibition: give the browser a fixed clock, e.g. 27. 12. 2026 15:00 and 28. 11. 2026, with Playwright's `page.clock.install()`), `menu` (the homepage with the "Více" menu open), `lightbox-foto`, `lightbox-plakat`, `lightbox-tym` and `lightbox-video` (the open lightbox: open the build's
Fotogalerie at `#album-<id>-foto-3`, a detail page at `#plakat`, Tábor – Vedoucí at `#foto-1` and Betlémy at
`#video-1`), and
`komponenty/fotogalerie-1-fotka` (the homepage Fotogalerie when the newest album has one photo) and
`komponenty/sezonni-menu` (the seasonal main-menu item), `komponenty/aktuality-malo-akci`, `komponenty/tabor-prihlasky`
and `komponenty/tooltip` (each one file, `light/all-sizes.html` and `dark/all-sizes-dark.html`; the tooltip only light)). Serve the build with `pnpm preview` and compare
screenshots plus block positions (`getBoundingClientRect()` of each `section[aria-labelledby]`).

- The mockup frames are fixed-width, so give the browser a viewport ~15 px wider for the scrollbar.
- The frames also have a fixed height: the gap above the mockup footer is not part of the design.
- Known, intentional differences: real photos instead of tinted placeholders, the countdown values,
  designed placeholders instead of the `[foto alba]` / `[foto N]` / `[plakát akce]` labels, the real Schola photos
  and video thumbnails instead of tinted boxes, the Společenství
  mládeže poster shown whole as its hero, the old site's full texts (Kronika, Schola "O nás") instead of the
  mockups' shortened ones, real Petrklíč covers and pages instead of
  `[obálka]` / `[strana]`, the service sheet intentions left out (or shown) instead of `[úmysl]` / `[jméno]`, the Tábor pages' real photos,
  quotes, team (every member with a photo) and years (a theme only where known) instead of the placeholders, Betlémy's
  2025 photos (designed placeholders for a season without them) and poster placeholder instead of `[foto betlému]` /
  `[plakát s trasou]`, the exhibitors' and the novelty's real photos, Instagram's real player instead of the mockup's
  drawn one, the reels' cover frames instead of `[náhled videa]`, and white digits on the
  blue 2nd-place circle, and calendar entries: the build
  links every event and keeps a mass in the services calendar when an event shares its time.

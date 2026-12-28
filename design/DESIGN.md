# farakurim.cz – redesign (handoff)

Spec for implementing the new website of **Římskokatolická farnost Kuřim**.
Each designed page has its own section: the **homepage** in sections 1–10, the other pages in sections 11–19 and
22–30. The **"Více" menu and sitemap footer** (section 20) and the **lightbox** (section 21) are shared by every page.
More pages will follow. Language of all UI copy: **Czech**. Approach: **mobile-first**.
Every page has a **light and a dark theme**.

## Contents of this folder

| Path | What it is |
|---|---|
| `DESIGN.md` | This spec, the source of truth for implementation |
| `mockups/{Main,Tablet,Desktop}.dc.html` | Homepage at 390, 834 and 1440 px (`Main` is the mobile one) |
| `mockups/Dark-{Mobile,Tablet,Desktop}.dc.html` | Homepage in the dark theme (section 10) |
| `mockups/Aktuality-*` | Aktuality page, same three sizes (section 11) |
| `mockups/Dark-Aktuality-*` | Aktuality page in the dark theme |
| `mockups/{,Dark-}Archiv-*` | Archiv aktualit (section 12) |
| `mockups/{,Dark-}Detail-*` | Detail akce, example: the jubilee mass (section 13) |
| `mockups/{,Dark-}DetailZruseno-*` | Detail of a cancelled event (13.7) |
| `mockups/{,Dark-}Bohosluzby-*` | Pořad bohoslužeb (section 14) |
| `mockups/{,Dark-}Kontakty-*` | Kontakty (section 15) |
| `mockups/{,Dark-}Kalendar-*` | Kalendář (section 16) |
| `mockups/{,Dark-}Petrklic-*` | Petrklíč – aktuální číslo (section 17) |
| `mockups/{,Dark-}PetrklicArchiv-*` | Archiv Petrklíče (section 18) |
| `mockups/{,Dark-}Fotogalerie-*` | Fotogalerie (section 19) |
| `mockups/{,Dark-}Lightbox-Foto-*`, `mockups/{,Dark-}Lightbox-Plakat-*` | The lightbox, open, for a photo and for a poster (section 21) |
| `mockups/{,Dark-}Podpora-*` | Finanční podpora (section 22) |
| `mockups/{,Dark-}Odkazy-*` | Odkazy (section 23) |
| `mockups/Nabozenstvi-*`, `mockups/Aktivity-*`, `mockups/Kronika-*`, `mockups/Schola-*`, `mockups/PodporaStarsi-*` (each also `Dark-`) | Sections 24–28 |
| `mockups/Sbor-*`, `mockups/Mladez-*`, `mockups/Katecheze-*` | More pages from the group template (27.1) |
| `mockups/{,Dark-}Menu-*` | Homepage with the "Více" menu open (section 20) |
| `mockups/Tooltip-Ukazka.dc.html` | Tooltip on icon-only buttons (section 5, Tooltips) |
| `mockups/{,Dark-}JednaFotka-*` | Homepage Fotogalerie when the newest album has one photo (section 5, Carousel) |
| `mockups/TaborInfo-*`, `mockups/TaborVedouci-*`, `mockups/TaborKontakt-*`, `mockups/TaborRocniky-*`, `mockups/Lightbox-Tym-*` (each also `Dark-`) | Tábor (section 29), and a leader's photo in the lightbox (29.3) |
| `mockups/{,Dark-}TaborRok-*`, `mockups/TaborPrihlasky.dc.html` (+ `Dark-`) | The current year's camp page and the five states of its registration panel (29.7) |
| `mockups/Betlemy-*`, `mockups/BetlemyPred-*`, `mockups/BetlemyPo-*` (each also `Dark-`) | Betlémy `/betlemy` during, before and after the exhibition (section 30) |
| `mockups/SezonniMenu.dc.html` (+ `Dark-`) | The seasonal main-menu item (4.1a) |
| `mockups/AktualityMalo.dc.html` (+ `Dark-`) | Homepage Aktuality with 3, 2, 1 and 0 events (4.4) |
| `mockups/{,Dark-}Lightbox-Video-*` | The video lightbox with an Instagram reel (section 30, Betlémy ve videu) |
| `assets/logo-farnost-kurim.svg` | Cleaned logo (also the future favicon) |

Desktop mockups are fluid with content max-width 1200 px; mobile and tablet are
drawn at a fixed 390 / 834 px.

**About the mockups:** they are design-tool sources (`.dc.html`), **not runnable pages**.
`<x-dc>`, `<sc-if>`, `<sc-for>`, `{{holes}}` and the `class Component extends DCLogic`
script are the design tool's templating. Read them for exact values (sizes,
colours, spacing, copy) and for the logic in the script blocks (countdown,
carousel, Aktuality filters). Do **not** copy their structure: they use inline
styles everywhere and are separate files per size and theme. Production should be
**one template per page + one shared stylesheet**, with header and footer as
shared partials. The files are kept exactly as the design canvas has them, so internal links in the
mockups point to other mockups (`Kontakty-Desktop.dc.html`); production uses the real routes
(`/`, `/aktuality/`, `/aktuality/archiv`, the detail page `/aktuality/<id>`
(`Detail-*` is the example `/aktuality/123`), `/porad_bohosluzeb`, `/kontakty`, `/kalendar`, `/petrklic/aktualni`, `/petrklic/archiv`, `/fotogalerie`); the theme toggle's link to the other theme's mockup stands for the JS toggle.

---

## 1. Design direction

Bright, happy and welcoming, built directly from the logo: four saturated colours on
a clean white background, with **angled "shard" shapes** borrowed from the logo's
facets. No dark or sad tones, no gradients, no emoji.

Each colour belongs to a section, consistently:

| Colour | Section |
|---|---|
| Blue | Next mass, Pořad bohoslužeb, Kontakty, primary actions |
| Magenta | Aktuality |
| Green | Fotogalerie |
| Orange | Petrklíč |

## 2. Tokens

### Colours

```css
:root {
  /* Brand (from logo) */
  --blue:    #1D71B7;  /* white text OK on it */
  --green:   #2EAC66;  /* decorative only, NOT for text / white-text fills */
  --magenta: #D60B51;  /* white text OK on it */
  --orange:  #F39200;  /* dark text (#1B2533) on it, never white */

  /* Text-safe shades (≥4.5:1 on white) for links and labels */
  --blue-ink:    #165A93;  /* hover #0F3F69 */
  --green-ink:   #17784A;
  --magenta-ink: #B0083F;
  --orange-ink:  #A85800;  /* deeper #8A4B00 on orange tint */

  /* Tints (card / section backgrounds, photo placeholders) */
  --blue-tint:    #EAF3FB;  /* alt #DCEBF8, divider on tint #D3E4F3 */
  --green-tint:   #DDF2E5;
  --magenta-tint: #FDEEF3;  /* alt #FBE0EA */
  --orange-tint:  #FFF3E0;  /* alt #FFEBCC */

  /* Neutrals */
  --ink:     #1B2533;  /* body text */
  --ink-2:   #3A4656;  /* secondary text */
  --muted:   #556070;  /* captions, meta; still ≥4.5:1 */
  --line:    #E6EAF0;
  --surface: #F4F6F9;  /* neutral cards, footer */
  --bg:      #FFFFFF;
  --dot-off: #C9D6E3;  /* inactive carousel dot */
}
```

### Typography

- Family: **Oxygen** 300 / 400 / 700 (self-host woff2, `font-display: swap`).
  Fallback stack: `'Segoe UI', 'Helvetica Neue', sans-serif`.
- Body line-height 1.5 (desktop 1.55).

| Role | Mobile | Tablet | Desktop |
|---|---|---|---|
| Body | 16 | 17 | 17 |
| Section H2 | 26 / 700 | 32 / 700 | 40 / 700, -0.015em |
| Card title | 17 / 700 | 18 / 700 | 20 / 700 |
| Next-mass time | 64 / 700, -0.03em | 76 | 84 |
| Countdown number | 28 / 700 | 34 | 30 |
| Eyebrow label (uppercase, +0.06em) | 13–14 / 700 | same | same |
| Meta / captions | 13–14 | 14–15 | 14–15 |

### Shape, spacing, depth

- Radii: buttons 14, small blocks 12–16, cards 18–24, big panels 24 (mobile) / 28 (tablet) / 32 (desktop), pills 999.
- Page side padding: 16 (mobile) / 32 (tablet, desktop). Desktop container max-width 1200 + 2×32.
- Section spacing: 40–48 (mobile), 56 (tablet), 80 (desktop).
- Shadow (next-mass card only): `0 12px 32px rgba(29,113,183,.16)`, larger on bigger screens.
- Touch targets ≥ 44 px; primary buttons 52 px tall.

### Breakpoints (mobile-first)

```css
/* base = mobile (≤ 767) */
@media (min-width: 768px)  { /* tablet  */ }
@media (min-width: 1200px) { /* desktop */ }
```

## 3. Signature elements

1. **Colour stripe:** a 6 px band of four segments, flex ratios 3 : 2 : 2 : 3
   (green, blue, magenta, orange). Sits under the header and on top of the footer.
2. **Shards:** decorative right triangles made with `clip-path` on `aria-hidden` spans:
   - Section heading marker: 16×22 (mobile) to 22×32 (desktop), `polygon(0 100%, 100% 0, 100% 100%)`, in the section colour, left of the H2.
   - Next-mass card: two overlapping triangles in the top-right corner (blue plus green on mobile/tablet, blue plus magenta on desktop), `polygon(0 0, 100% 0, 100% 100%)`.
   - Petrklíč panel: an orange triangle in a bottom corner.
   - Desktop carousel: green and orange triangles in the top-left corner.

## 4. Homepage structure

Order is the same at every breakpoint. Differences per breakpoint are noted.

### 4.1 Header
- Logo (`assets/logo-farnost-kurim.svg`, ratio 421:681) with a two-line brand: small "Římskokatolická farnost" (muted) over a large bold **"Kuřim"**.
- **Mobile:** a hamburger button (48×48, blue tint) opens a vertical menu under the stripe.
- **Tablet:** a blue **"Ohlášky"** button (downloads this week's PDF) plus the hamburger; the menu opens as a 3-column grid of pills.
- **Desktop:** an inline nav (Úvod · Aktuality · Bohoslužby · Fotogalerie · Petrklíč · Kontakty), the current page as a blue-tint pill with `aria-current="page"`, and a blue **"Ohlášky"** button with a file-download icon (it downloads this week's ohlášky PDF). Nav items use `padding: 0 12px`. Kalendář is **not** a menu item: it is reached from the homepage week calendar, the Bohoslužby page and in-page links.

### 4.1a Seasonal main-menu item (Petrklíč / Betlémy / Tábor)

Mockup: `mockups/SezonniMenu.dc.html`. The fifth main-menu item (between Fotogalerie and Kontakty) changes with the season:

| Period | Label | Link | Icon |
|---|---|---|---|
| 1. 11. – the last day of the nativity exhibition (around 6. 1.) | **Betlémy** | `/betlemy` (section 30) | 16 px star in orange-ink |
| 1. 3. – the last day of the summer camp | **Tábor** | `/farni_tabor/informace` (later the current year's camp page) | 16 px tent in magenta-ink |
| the rest of the year | **Petrklíč** | `/petrklic/aktualni` | none (as now) |

- The text stays in the normal menu style; only the icon carries the colour. On its own page the item is the usual current pill in its section colour (Betlémy: orange tint `#FFF3E0` / `#A85800`; Tábor: magenta tint / magenta-ink), with `aria-current="page"`.
- Same in the tablet grid and the mobile drawer (icon before the label).
- The switch dates come from the admin (the exhibition's last opening day, the camp's end date), never hard-coded. Compute the item server-side for the current Prague date; pages are cached, so purge the cache when the period changes.
- Petrklíč, Betlémy and the Tábor pages stay reachable all year from the "Více" menu and the footer (20.1), so nothing disappears when the item rotates.

### 4.2 Hero carousel
- 7 photos, **different file per breakpoint**: `/assets/img/pozadi/{sm|md|lg}/{1-7}.webp`.
- Height: 300 (mobile, full-bleed), 420 (tablet, full-bleed), 540 (desktop, rounded 32, left column).
- Controls: prev/next round buttons (white 92 %) and a white pill holding 7 dots; the active dot is a 24 px blue bar, inactive dots are 8 px circles.
  Tablet: arrows and dots in a row near the bottom (above the overlapping card). Desktop: dots bottom-left, arrows bottom-right.
- **Mobile uses a compact control instead**, so the photo stays visible: one small translucent dark pill **centred horizontally** near the bottom (just above the overlapping next-mass card), `rgba(17,25,35,0.55)` with a 6 px backdrop blur. It holds a 40 px "‹" button, the dots (6 px tall, 5 px apart; active = 16 px white bar, others 6 px white at 50 %) and a 40 px "›" button. About 180 × 40 px in total. The dots are only an indicator (`aria-hidden`); navigation is by the two buttons and **swipe**. Same in the dark theme.

### 4.3 Next mass ("Nejbližší mše svatá"), the most important block
- A white card. **Mobile/tablet:** overlaps the carousel (negative top margin −44 / −72). **Desktop:** sits beside the carousel (flex-wrap row: carousel `flex: 999 1 560px`, card `flex: 1 1 380px`).
- Content: eyebrow, day line ("Zítra · neděle 4. 10."), **huge time** in blue, place plus church with a pin icon, a **countdown** (3 tiles: days / hours / minutes, Czech plurals), a "Následující bohoslužby" list (next 2), and a way to the Bohoslužby page.
- Mobile: the primary button **"Pořad bohoslužeb (PDF)"**, the caption "Ohlášky na týden …", and under it the centred link **"Pravidelné bohoslužby a ohlášky →"** (to `/porad_bohosluzeb`, 44 px tap target).
- Tablet: two columns inside the card (time and the link left, countdown and list right). The PDF lives in the header ("Ohlášky" button), so the card has no PDF button; it has the link "Pravidelné bohoslužby a ohlášky →" as on desktop.
- Desktop: the PDF button lives in the header; the card ends with the link "Pravidelné bohoslužby a ohlášky →". Every size thus links the card to the Bohoslužby page.
- The countdown can be switched off (it's an optional feature).

### 4.3a "Tento týden" week calendar (blue)

Placed **directly after the next-mass block and before Aktuality**. The parish
considers the calendar essential, so it is the second thing visitors see.

- **Header:** H2 "Tento týden" with the blue shard (26 / 32 / 40 px) and, under it, the muted range "po 28. 9. – ne 4. 10.". On the right: two 44 px buttons **"Předchozí týden" / "Další týden"** (chevrons, `aria-label`) and the link "Celý kalendář" to `/kalendar`. Navigating changes the title to "Příští týden" / "Minulý týden" / "Týden 12. 10." (the H2 is `aria-live="polite"`). Without JS the buttons can be links `?tyden=2026-W41`.
- **The week runs Monday → Sunday** (Czech convention), never "today + 6 days". 7 day cards in an ordered list.
- Each **upcoming day** card (today and later):
  - header: "Dnes" / "Zítra" / weekday in bold, the date muted on the right ("so 3. 10.", "5. 10.");
  - **events** (Události calendar): 4 px magenta bar, time ("celý den", "18:30") in magenta-ink, title in bold, linked when the event has a detail page. **Titles are clamped to 2 lines** (`-webkit-line-clamp: 2`, full title stays in the DOM / `title` attribute);
  - **overflow rule – the same as the Kalendář grid (16.2):** with 1–2 events show all of them; with **3 or more** show the first event and a **"+N další"** badge (magenta tint `#FDEEF3`, magenta-ink, radius 6, 13 px bold) that links to `/kalendar` with that day selected (`/kalendar?den=2026-10-04`). So a card holds at most two event rows and the row of cards keeps an even height however busy a day is;
  - **one compact services line** (Bohoslužby calendar): blue bar, label "Bohoslužby", times joined with " · " ("8:00 · 9:30 · 11:00");
  - "Bez programu" when the day is empty.
- Today: blue-tint background with a 2 px blue border. Other days: `--surface`.
- **Past days of the current week:**
  - **Mobile / tablet:** collapsed to **narrow 76 px cards** at opacity 0.55: short weekday ("Po"), date, and a summary ("2× mše · 1 akce" or "—"). This keeps today in view on the first screen without scrolling the row. Also scroll the row so that today is the first fully visible card (`scrollIntoView({inline: 'start'})` on load) as a safety net.
  - **Desktop:** full cards in the 7-column grid at opacity 0.55.
  - In other weeks (prev/next) all days are full cards; a past week is fully dimmed.
- Layout: mobile, a horizontal scroll row of 200 px cards (bleeds to the screen edges, 16 px inner padding); tablet, the same with 210 px cards and 32 px padding; desktop, `grid-template-columns: repeat(7, minmax(0, 1fr))`, gap 12.
- Data: the same source as the Kalendář page (16.4). Render server-side; the week navigation can fetch `/kalendar/tyden?od=YYYY-MM-DD` (HTML fragment or JSON).

### 4.4 Aktuality (magenta)
- The 3 nearest events on mobile, 4 on tablet/desktop. "Všechny aktuality" link to `/aktuality/`.
- **Mobile/tablet:** a horizontal card with a date block (64–72 px; magenta fill for the highlighted item, white otherwise) plus title and excerpt. Tablet uses a 2×2 grid.
- **Desktop:** vertical cards with a poster image (210 px tall, rounded 24) and a date chip overlaid top-left, then title and excerpt. Grid **`repeat(4, minmax(0, 1fr))`** – fixed four columns, not `auto-fit`, so with fewer events the cards keep their width and the posters are not stretched and cropped.
- **Fewer than 4 events** (desktop; mockup `mockups/AktualityMalo.dc.html`): the rest of the row is one dashed card (2 px `--line` dashed border, radius 24, height 210, spanning the free columns) with a calendar icon tile, "Další akce připravujeme", "Bohoslužby a pravidelná setkání najdete v kalendáři farnosti." and the link "Kalendář farnosti →" (icon left, text right, padding 24 / 28). With **3 events** the card is only one column wide, so it gets a compact version: everything centred in a column with 20 px padding – a 44 px icon tile, "Další akce připravujeme" (17 px bold) and the link; no description. **No events:** the section stays; instead of the grid a surface panel "Teď žádnou akci neplánujeme" with the buttons "Kalendář farnosti" and "Archiv aktualit". Mobile and tablet need nothing extra (cards stack / the 2 × 2 grid simply has fewer cells); with no events they show the same panel, stacked.
- A progress pill (11.7, "Průběh akce"): "Právě probíhá" while the event is running, otherwise "Dnes v 18:00" or "Další setkání 25. 10.". Only a running event is highlighted: the card uses the magenta tint background and its date block the magenta fill.

### 4.5 Fotogalerie (green) – carousel of the newest album

- Header: H2 "Fotogalerie" with the green shard, link "Celá fotogalerie" to `/fotogalerie`.
- **Stage** (`role="region" aria-roledescription="carousel"`, label "Fotografie z alba …"): the photos of the **newest album** one at a time. Ratio 4:3 on mobile, 16:9 on tablet, 16:10 on desktop; radius 20 / 24 / 28. 48 px round prev/next buttons (white 92 %, dark icon) at the sides, and a counter pill "3 / 12" bottom-right (`aria-live="polite"`). Swipe on touch; arrow keys when focused. Autoplay: the next photo every 6 s (wrapping around), with the rules in section 5.
- Caption under the stage: the date (muted), album title (bold), link "Celé album →".
- **"Další alba"**: the next 3 albums as compact rows (88×66 thumbnail, date, title), on `--surface`, radius 16. Mobile/tablet: under the stage. Desktop: a column beside the stage (stage `flex: 999 1 640px`, list `flex: 1 1 340px`).
- Photos load lazily except the first; use the Zonerama `sm`/`md` image sizes via `srcset`.

### 4.6 Petrklíč (orange) and Kontakty (blue)
- Mobile: two stacked blocks. Tablet: side by side (2 columns). Desktop: `auto-fit, minmax(min(440px,100%),1fr)`.
- **Petrklíč:** orange-tint panel, cover thumbnail (portrait about 1:1.41, white, shadow), eyebrow "Farní zpravodaj", title "Petrklíč 1/2026", one-line description, orange button **"Číst Petrklíč (PDF)"** (dark text), link "Archiv starších čísel".
- **Kontakty:** blue-tint panel with icon rows: address, phone, email, úřední hodiny. Outline button or link "Všechny kontakty" to `/kontakty`. Desktop shows the rows in a 2-column grid.

### 4.7 Footer

**Superseded by the sitemap footer in section 20.**
- Stripe on top, surface background. Logo plus "Římskokatolická farnost Kuřim", the line "Kuřim · Moravské Knínice · Jinačovice · Česká", bank account, link "Virtuální prohlídka kostela".

## 5. Behaviour

### Carousel
- Prefer a CSS scroll-snap track (`overflow-x:auto; scroll-snap-type:x mandatory`) plus small vanilla JS for arrows, dots and autoplay.
- `<picture>` per slide: `lg` at `(min-width:1200px)`, `md` at `(min-width:768px)`, and `sm` as the `<img>` fallback.
- Slide 1 `fetchpriority="high"`, others `loading="lazy"`. Meaningful `alt` per photo.
- Autoplay (every carousel, 6 s) pauses on hover and focus and while the carousel is off screen, stops for good once the visitor swipes or uses the arrows, dots or arrow keys, and is off under `prefers-reduced-motion`.
- Buttons have `aria-label` ("Předchozí fotografie", "Další fotografie", "Fotografie N"); the active dot has `aria-current="true"`.
- **Too few photos to scroll → no carousel.** When every photo fits at once (1 photo, or in an album strip no more than the visible count: 1 on mobile, 2 on tablet, 3 on desktop), render plain images: **no arrows, dots, counter, swipe or autoplay**, and drop `aria-roledescription="carousel"` (each image keeps its `alt`). From one photo more than fits, the normal carousel applies (with 2 photos the arrows wrap around).
  - **Hero (4.2):** one photo stays at full size, as a static image. With no photos, show the brand tint with the corner shards, so the next-mass card still has something to overlap.
  - **Homepage Fotogalerie (4.5):** the single photo fills the stage and is a link to the lightbox; the date, the album title, "Celé album →" and "Další alba" stay. Mockup: `mockups/JednaFotka-*` (light and dark, three sizes).
  - **Album strip (19):** photos keep their normal tile width and line up from the left (a 2-photo album on desktop shows two tiles and an empty third slot); they are never stretched. The count uses Czech plurals: "1 fotografie", "2–4 fotografie", "5 fotografií". The Fotogalerie mockups include a 2-photo album (Den národnostních menšin) and a 1-photo album (Poutní mše v Jinačovicích).
  - **Lightbox (21):** with one photo, no prev/next buttons, no swipe hint, no thumbnails and no swipe; the top bar ("1 / 1" and the title), the caption, Zavřít and the Zonerama link stay.

### Motion
- **Colour changes fade (~150 ms)** on everything interactive (links, buttons, pills, cards, menu items), also under `prefers-reduced-motion`.
- **Movement only when motion is allowed** (`prefers-reduced-motion: no-preference`):
  - the menu (the "Více" panel and the mobile/tablet drawer) slides in 8 px (200 ms);
  - accordions (`<details>`: footer and drawer groups, PULS table, Starší projekty yearly breakdown) open by height (200 ms);
  - photos that open something (gallery strips, homepage Fotogalerie thumbnails, Schola thumbnails and video cards, event posters) zoom the image to 103 % on hover (300 ms) inside their rounded frame;
  - the Finanční podpora progress bars fill from the left (700 ms) when they come into view;
  - photos and Petrklíč pages fade in once loaded (300 ms).
- The copy buttons' "Zkopírováno" fades in with a tick icon.
- **No** lift or shadow on hover, **no** page transitions, **no** whole-page animation on a theme switch.

### Tooltips
Mockup: `mockups/Tooltip-Ukazka.dc.html` (light, dark and lightbox), plus hover/focus in every mockup.
- **Only for buttons that show just an icon:** the theme toggle (all pages), and in the lightbox on tablet/desktop Zavřít, Předchozí / Další and the zoom buttons (Oddálit, velikost, Přiblížit). Buttons with a visible text label get none.
- **Text = the button's `aria-label`**, phrased as the action: "Přepnout na tmavý režim" / "Přepnout na světlý režim", "Zavřít (Esc)", "Další fotografie", "Přiblížit".
- **Look:** a pill under the button, aligned to its right edge (left edge for a button at the left side, centred and **above** for the lightbox zoom bar), 10 px gap, a 5 px arrow pointing at the button's centre; padding 7×11, radius 8, 14 px bold, no wrapping, above everything else (`z-index`).
  - light pages: `--ink` fill, white text;
  - dark pages: `#EEF2F7` fill, `#111923` text;
  - lightbox (always dark): white fill, `#0B1118` text.
- **Behaviour** (WCAG 1.4.13):
  - mouse: appears after **400 ms** of hover, fades in 120 ms (no movement);
  - keyboard: appears **immediately** on `:focus-visible`;
  - hides when the pointer or focus leaves, or on **Esc** (Esc does not also close the lightbox while a tooltip is open, the first Esc only hides the tooltip); moving the pointer onto the tooltip keeps it open;
  - **never on touch**: only under `@media (hover: hover)` for hover, and not on mobile layouts.
- **Markup:** one shared tooltip element (`role="tooltip"`, `aria-hidden="true"` so the label is not read twice) positioned by JS, or a CSS `::after` with `content: attr(data-tip)` as in the mockups. Remove the **`title` attribute** from these buttons: it duplicates the label, shows the browser's own tooltip and never appears on focus.
- On mobile, the theme switch confirms itself with a short status message ("Tmavý režim zapnut", `role="status"`, 2 s) instead of a tooltip.

### Next mass and countdown
- **Server-side** computes the next mass from the regular schedule **plus exceptions**, and renders it into HTML (works without JS).
- Emit `<time datetime="YYYY-MM-DDTHH:MM">`. JS reads it, updates the countdown every 20–30 s, and when the time passes, swaps to the next item (embed the next few as JSON).
- Czech plurals: 1 den / 2–4 dny / 5+ dní; hodina/hodiny/hodin; minuta/minuty/minut.
- Day label: "Dnes", "Zítra", otherwise the capitalised weekday. Date format `4. 10.`
- The mockup's script block contains a working reference implementation (regular schedule only).

Regular schedule (from `/porad_bohosluzeb/`):

| Day | Time | Place |
|---|---|---|
| Po | 8:00 | Kuřim, kostel sv. Maří Magdalény |
| Čt | 18:00 (adorace 17:30) | Kuřim |
| Pá | 16:45 (1. pátek 18:15) | Kuřim |
| Pá | 18:00 (1. pátek 17:00) | Moravské Knínice, kostel sv. Markéty |
| So | 8:00, only on the first Saturday | Kuřim |
| Ne | 8:00, 9:30 | Kuřim |
| Ne | 11:00 | Moravské Knínice |
| | dle domluvy | Jinačovice |

The first-Friday and first-Saturday variants, and week-specific changes from the
ohlášky (e.g. 4. 10.: second mass in Kuřim at 11:00, Moravské Knínice at 9:30),
must come from the exceptions data, not be hard-coded.

## 6. Homepage data sources

| Block | Source |
|---|---|
| Pořad bohoslužeb PDF | latest uploaded file in `nahrane/porady_bohosluzeb/` (current: `6ab9325f1b46d.porad_bohosluzeb.pdf`), plus its date range for the caption |
| Aktuality | existing news records: upcoming or ongoing (end ≥ today), sorted by start date; poster image from `nahrane/aktuality/` |
| Fotogalerie | Zonerama `FarnostKurim/425053`, cached server-side (about 1 h): albums with title, date, photo count and photo URLs (the newest album's photos feed the carousel) |
| Petrklíč | newest issue record, `petrklic/pdf?id=…`; cover thumbnail generated from PDF page 1 on upload |
| Kontakty | Křížkovského 55/5, 664 34 Kuřim · 723 661 146 · fara.kurim@seznam.cz · Po 9:00–10:00, Čt 19:00–20:00 (mimo letní prázdniny), jindy dle domluvy |
| Footer | bank account 247704317/0300 · `/virtualni_prohlidka/` |

## 7. Accessibility

- Real `<a>` and `<button>` elements; icon-only buttons get `aria-label`; all decorative shards and the stripe are `aria-hidden`.
- Text contrast ≥ 4.5:1. Use the `*-ink` shades for coloured text. Never white on green or orange.
- `<html lang="cs">`. One `<h1>` per page (the mockups use the next-mass heading; consider a visually hidden brand H1 instead) and H2 per section.
- The menu toggle uses `aria-expanded` and `aria-controls`.

## 8. Placeholders in the mockups (replace with real content)

- Carousel slides are tinted boxes labelled with their intended file path.
- `[foto alba]`, `[plakát akce]` and `[obálka čísla]` are placeholders for album covers, news posters and the Petrklíč cover.
- News texts were written from the current site's news on 3. 10. 2026. In production they come from the database.

## 9. Assets to add to the repo

- Oxygen woff2 (300, 400, 700), self-hosted.
- `favicon.svg` = `assets/logo-farnost-kurim.svg`, plus a 180×180 PNG `apple-touch-icon` and a 32×32 PNG fallback.

## 10. Dark theme

Same layout, components and section colours; only the tokens change. The mood
stays **friendly, not gloomy**: a deep blue-tinted night ground (never pure black),
the four brand colours kept as fills, and lighter shades of them for text.
Mockups: `mockups/Dark-{Mobile,Tablet,Desktop}.dc.html` and `mockups/Dark-Aktuality-*`.

### Switching

- Default: follow the OS with `prefers-color-scheme: dark`.
- Manual override: a 44×44 icon button (sun/moon) in the header, before the
  hamburger on mobile/tablet and after the nav on desktop. It sets
  `<html data-theme="light|dark">`, saved in `localStorage`, applied by a tiny inline
  script in `<head>` before CSS paints (no flash). `aria-label="Přepnout na tmavý režim"` /
  `"Přepnout na světlý režim"`, `aria-pressed` reflects the dark state, and the same text appears as a tooltip on hover and focus (section 5, Tooltips).
  The mockups show it (moon in light, sun in dark); in the design tool's Play
  mode it jumps to the other theme's artboard.
- Set `color-scheme: light` / `color-scheme: dark` on `:root` so form controls
  and scrollbars follow.

```css
:root { color-scheme: light; /* light tokens from section 2 */ }

@media (prefers-color-scheme: dark) {
  :root:not([data-theme="light"]) { /* dark tokens */ }
}
:root[data-theme="dark"] { /* dark tokens (same block) */ }
```

### Dark tokens

Same variable names as section 2, so components never reference raw hex.

```css
/* dark */
:root {
  color-scheme: dark;

  /* Brand fills: unchanged */
  --blue:    #1D71B7;  /* white text on it: 5.1:1 */
  --green:   #2EAC66;  /* decorative only */
  --magenta: #D60B51;  /* white text on it: 5.2:1 */
  --orange:  #F39200;  /* text on it must be --on-orange */
  --on-orange: #111923; /* light theme: #1B2533 */

  /* Text-safe shades become LIGHTER */
  --blue-ink:    #7DB8EE;  /* hover #A9D1F5 */
  --green-ink:   #5FD394;
  --magenta-ink: #FF7AA6;
  --orange-ink:  #FFB547;  /* deeper on orange tint: #FFC266 */
  --time:        #6AAEEA;  /* big next-mass time (light theme: --blue) */

  /* Tints become dark tinted surfaces */
  --blue-tint:    #172A40;  /* alt #1C3350, divider on tint #24405E */
  --green-tint:   #163A2A;
  --magenta-tint: #331824;  /* alt #40192B */
  --orange-tint:  #33240F;  /* alt #3D2A12 */

  /* Neutrals */
  --ink:      #EEF2F7;
  --ink-2:    #C3CCD8;
  --muted:    #9AA6B5;
  --line:     #2A3648;  /* lighter divider #243042 */
  --surface:  #18212F;  /* neutral cards, footer */
  --raised:   #1F2B3D;  /* small white blocks in light theme: date tiles, pills, Petrklíč cover */
  --card:     #1C2738;  /* next-mass card (light: #FFFFFF) */
  --bg:       #111923;  /* page, header */
  --dot-on:   #7DB8EE;  /* light: #1D71B7 */
  --dot-off:  #5A6B82;  /* light: #C9D6E3 */
  --overlay:  rgba(17,25,35,.88);  /* carousel buttons and dot pill (light: rgba(255,255,255,.92)) */
  --shadow:   rgba(0,0,0,.45);     /* light: rgba(29,113,183,.16), Petrklíč cover rgba(168,88,0,.18) */
}
```

Light-theme roles that were all plain `#FFFFFF` split into three in dark:
**`--bg`** (page, header, mobile menu), **`--card`** (next-mass card) and
**`--raised`** (date tiles, "Právě probíhá" pill, nav pills, Petrklíč cover).
Add `--on-orange`, `--time`, `--raised`, `--card`, `--dot-on`, `--overlay`
and `--shadow` to the light token set too, with the light values noted above.

### What stays the same

- Brand fills (blue/magenta buttons and date blocks with white text, orange
  Petrklíč button with dark text), shards, the colour stripe and the logo. The
  logo colours read well on `--bg`; no separate dark logo is needed.
- Layout, sizes, radii, type scale.

### Contrast (checked)

| Pair | Ratio |
|---|---|
| `--ink` on `--bg` / `--card` | 15.7 / 13.4 |
| `--ink-2` on `--card` | 9.3 |
| `--muted` on `--bg` / `--card` / `--surface` / `--raised` | 7.2 / 6.1 / 6.6 / 5.8 |
| `--blue-ink` on `--bg` / `--card` / `--blue-tint` | 8.4 / 7.1 / 6.9 |
| `--time` on `--card` | 6.3 |
| `--green-ink` on `--bg` | 9.5 |
| `--magenta-ink` on `--bg` / `--magenta-tint` / `--raised` | 7.2 / 6.6 / 5.8 |
| `--orange-ink` on `--orange-tint` | 8.5 |
| white on `--blue` / `--magenta` | 5.1 / 5.2 |
| `--on-orange` on `--orange` | 7.5 |
| `--dot-on` on `--overlay` | ≥ 4.8 |

### Photos and images in dark

- Carousel and album photos: no filter. Optionally `filter: brightness(.92)` on
  very bright photos only; never invert.
- News posters (often white paper): show on `--raised` with 8–12 px padding and
  rounded corners, so a white poster reads as a card instead of a glaring hole.
- Petrklíč cover: real cover image as is, with the dark `--shadow`.

## 11. Aktuality page (`/aktuality/`)

Mockups: `mockups/Aktuality-*`. Uses the same tokens, header, footer, stripe and
shards as the homepage. Section colour: **magenta**.

### 11.1 Shared header rule (applies to every page)

The current page's nav item uses **its section's** tint and ink with
`aria-current="page"`: Aktuality is a magenta-tint pill with magenta-ink text
(desktop and the tablet menu grid) and bold magenta-ink text in the mobile list.
The homepage's "Úvod" keeps the blue pill.

### 11.2 Page structure (top to bottom)

1. **Breadcrumb**: `Úvod › Aktuality` (14/15 px, muted), in a `<nav aria-label="Drobečková navigace">`.
2. **H1 "Aktuality"**: 36 / 44 / 56 px bold (mobile / tablet / desktop), magenta shard on the left (20×28 / 24×34 / 28×40).
3. **Featured event ("Doporučujeme")**: one pinned event.
   - Magenta-tint panel, radius 24 / 28 / 32, magenta and orange triangles top-right.
   - Poster 96×136 (mobile, beside the button) / 200×282 (tablet, left) / 236×334 (desktop, left), white with soft shadow.
   - Eyebrow "Doporučujeme" (uppercase, magenta-ink), H2 title 26 / 32 / 44 px, date and place rows with calendar and pin icons (magenta-ink), description, magenta button "Plakát" / "Zobrazit plakát" and an outline button **"Více o akci"** to the detail page.
   - The pinned event is **not repeated** in the list below. No pinned event means the panel is not rendered.
4. **Filters and count**: see 11.3.
5. **Grouped event list**: see 11.4 and 11.5.
6. **"Načíst další aktuality"**: magenta outline button (52 px). Full-width on mobile, centred on larger screens. See 11.6.
7. **"Archiv aktualit" panel**: surface background, heading, one line "Starší pozvánky a ohlédnutí za proběhlými akcemi.", link or outline button "Otevřít archiv" to `/aktuality/archiv` (section 12).

### 11.3 Filters

Chips (single choice) replace the old "Vytvořeno", "Zobrazit prvních N" and
"Archivované" controls. Visitors filter by **when the event happens**, not when it
was posted.

| Chip | Shows |
|---|---|
| **Nadcházející** (default) | everything not yet finished (end ≥ today), including ongoing and long-term |
| Tento týden | events overlapping today … next Sunday, except long-term |
| Tento měsíc | events overlapping the current calendar month, except long-term |
| Dlouhodobé | long-term series only (see 11.5) |
| Vše | everything, including finished events in a "Proběhlo" group |

- Chips are 44–46 px tall pills. Active: magenta fill, white text. Inactive: surface fill, ink text, `--line` border.
- Mobile: one horizontally scrollable row that bleeds to the screen edges. Tablet and desktop: wrapping row, with the count on the right.
- Implement as **links** with a query parameter (e.g. `?kdy=tyden|mesic|dlouhodobe|vse`), so the filter works without JS and can be shared. JS may enhance it to swap the list without a reload. Use `aria-current="true"` on the active link (the mockups use `aria-pressed` on buttons).
- Count with `aria-live="polite"`, Czech plural agreement on both verb and noun: **"Zobrazena jedna akce"**, **"Zobrazeny 2 akce"** (2–4), **"Zobrazeno 5 akcí"** (0 and 5+).
- Empty state: "V tomto období nejsou žádné akce." in a surface panel.

### 11.4 Grouping

- Group by **start month**: "Říjen 2026", "Prosinec 2026"… (magenta-ink H3, 18 / 20 / 24 px, followed by a hairline). Ongoing events belong to the month they started.
- Then **"Dlouhodobé akce"** (blue-ink heading).
- Then **"Proběhlo"** (muted heading, only under "Vše"). Its cards are drawn at 72 % opacity with a "Proběhlo" tag.
- Within a group, sort by start date ascending.

### 11.5 Event card

| Part | Mobile | Tablet | Desktop |
|---|---|---|---|
| Layout | date block + title/meta row, then text, tags, actions | date block · content · poster | date block · content · poster |
| Date block | 60×68 | 72×80 | 88×96 |
| Title (H4) | 17 | 20 | 24 |
| Poster thumbnail | hidden (reachable through the attachment button) | 108×152 | 132×186 |
| Card | white, `--line` border, radius 20, padding 16 | radius 24, padding 20 | radius 28, padding 24 |

- **Date block**: magenta-tint fill with magenta-ink text: day(s) on top ("7.", "2.–4.") and month in the genitive below ("října", "prosince"). Filled **magenta with white text** while the event is running ("Právě probíhá", 11.7). Long-term series show the weekday and time ("čt / 18:30") or a month range ("III–XI / 2026").
- **Tags** (13–14 px pills):
  - `now` "Právě probíhá": magenta / white
  - `today` "Dnes v 18:00" (a meeting later today): magenta tint / magenta ink
  - `next` "Další setkání 25. 10." (a series between its meetings): blue tint / blue ink
  - `deadline` "Přihlášky do 10. 10.": orange tint / `#8A4B00` (dark: `--orange-tint` / `#FFC266`)
  - `info` "300 Kč", "7 setkání", "Každý týden": blue tint / blue ink
  - **free tags** (entered by the editor, e.g. "Pro rodiny"; a cancelled or postponed event is **not** a free tag but the event's status, 11.9), each in its own colour:
    - blue (default): blue tint / blue ink
    - orange: orange tint / `#8A4B00` (dark: `--orange-tint` / `#FFC266`)
    - magenta: magenta tint / magenta ink (the colours of the date block)
    - grey: surface / ink-2 (like "Proběhlo")
  - `past` "Proběhlo": surface / ink-2
  - **Order:** the progress tag ("Právě probíhá", "Dnes v …" or "Další setkání …", at most one), the deadline, the computed tags (price, "N setkání", "Každý týden"), then the free tags, and "Proběhlo" last.
  - "N setkání" is the number of meetings listed for a series (11.7).
- **Meta**: the full date/time text ("pátek 2. – neděle 4. 10. 2026", "neděle 25. 10. 2026 · 9:30") and the place with a pin icon.
- **Series of meetings** (a course, a cycle of evenings): the date block and the date line show the **first meeting** ("od neděle 11. 10. 2026"). "vždy 18:00–20:30" is added only when all meetings share the event's time; otherwise the time is left out of the line.
- **Text**: a short description (aim for 1–2 sentences, clamp to 3 lines on mobile).
- **Actions** (44 px, surface fill, radius 12):
  - attachments: file icon in magenta-ink, label plus type in muted ("Plakát PNG", "Pozvánka PDF");
  - external links and e-mail: arrow-out icon in blue-ink.
- **Poster thumbnail**: rendered with `object-fit: contain` on the event's tint, so portrait posters are never cropped. Dark theme: add 8–12 px padding (section 10).
- The **card title is a link** to the event's detail page (section 13), stretched over the whole card: a click anywhere on the card opens the detail, and hovering the card underlines the title. The attachment and link buttons stay separate targets above it; don't wrap the card in one link (screen readers announce only the title).

### 11.6 Paging

10 cards per page. "Načíst další aktuality" is a real link to `?strana=2` (keeps
the active filter). With JS it fetches and appends the next page and moves focus
to the first new card. Hide the button on the last page.

### 11.7 Data each event needs

| Field | Notes |
|---|---|
| title | required |
| start, end | dates; end optional (single day) |
| start time, end time | optional clock times ("18:00", "20:30"); an end time only with a start time, and after it. Shown together as "18:00–20:30" |
| place | free text |
| text | short description |
| poster | image, used for thumbnail and featured panel |
| attachments[] | label, file (type shown from extension) |
| links[] | label, URL (http or mailto) |
| tags | price, registration deadline (date), the series' meetings (dates, each with an optional own time or end day; their count is the "N setkání" tag), free tags (label and colour: blue, orange, magenta or grey) |
| long-term | set by the editor, never derived: either "every week on the start's weekday at a time" (a weekly series with no end date list, shown with the "Každý týden" tag and the weekday and time in the date block) or "other long-running event" (e.g. an exhibition, shown with a month range "III–XI"). A series of meetings with listed dates is **not** long-term: it is a normal event shown by its first meeting. |
| pinned | boolean; at most one pinned event is shown in "Doporučujeme" |
| status | `aktivní` (default), `zrušeno` or `přesunuto` (11.9) |
| status note | optional one sentence for the reader ("Akce se ruší z důvodu nemoci přednášejícího.") |
| original date | for `přesunuto`: the date before the move; start/end hold the new date |
| cancelled meetings | for a series: the dates of meetings that don't take place, with an optional note |

The progress ("Právě probíhá", "Dnes v …", "Další setkání …") and "Proběhlo" are **computed**, never stored:

**Průběh akce** (progress, from the meetings, their times and the current Prague time):

- A meeting on one day with a clock time ("18:00–20:30") **runs from its start time to its end time**; with only a start time ("9:30"), until midnight. Before the start time that day it is "Dnes v 18:00"; after the end time it shows no progress tag.
- A meeting without a clock time ("po mši", or none) and every day of a multi-day meeting (2.–4. 10.) runs **all day**.
- A single event is one meeting (its start to end). A series (below) runs only on its meeting days; between them, once the first meeting has started, it shows **"Další setkání 25. 10."** with the next meeting that takes place (dropped meetings, 11.9, are skipped).
- Long-term and cancelled events have no progress.
- **"Proběhlo"** goes by the date: from the day after the event's last day.

**Series of meetings:** a series stores the date of **every meeting**, not just a count. A meeting either uses the event's time, has its own time, or lasts several days (e.g. a weekend retreat: start and end day). Series are **not assumed to be weekly**. In the calendar (section 16) and in the "Přidat do kalendáře" `.ics` file (13.2), **each meeting is its own entry** at its own time. For a series, start = the first meeting, end = the last meeting.

### 11.8 Dark theme

Same mapping as section 10. The new pieces map as follows:
- featured panel: `--magenta-tint`;
- featured poster shadow: light `rgba(214,11,81,.12)` becomes `--shadow`;
- cards: `--raised`;
- chips: inactive `--surface` with `--line` border, active magenta with white text.

The mockups in `mockups/Dark-Aktuality-*` show the result.

### 11.9 Cancelled and postponed events

Cancellation is a **status** of the event (11.7), not a free tag, so the whole site
can react to it. Never delete a cancelled event: people may have saved it, shared it
or added it to their calendar. The mockups show one example of each state in October
("Přednáška o Turínském plátně" zrušeno, "Drakiáda na farní zahradě" přesunuto, and
one dropped meeting of "Manželské večery").

**Status note line.** A new line under the date/place meta, before the text:
info-circle icon (16–17 px) + **bold label** + the note, 15 / 16 / 17 px:

| State | Label | Colour (light / dark) |
|---|---|---|
| zrušeno | "Zrušeno:" + status note | magenta-ink `#B0083F` / `#FF7AA6` |
| přesunuto | "Přesunuto" + "ze soboty 17. 10. kvůli předpovědi počasí." (original date, then the note) | `#8A4B00` / `#FFC266` |
| a series meeting dropped | "Změna:" + "setkání 18. 10. odpadá, ostatní termíny platí." | `#8A4B00` / `#FFC266` |

**Zrušeno – card:**
- stays in its month group (11.4) until its original end date, then moves to the archive;
- tags: only **"Zrušeno"**, a solid pill in ink with white text (dark: `--ink` fill with `#111923` text). Price, deadline, "N setkání" and free tags are hidden;
- date block: `--surface` fill with `--ink-2` text, the day **struck through** (`text-decoration: line-through`);
- the date line is struck through too; the title is **not** (it must stay readable);
- poster thumbnail: `filter: grayscale(1)`; attachments stay;
- full opacity (unlike "Proběhlo"): the information is still current;
- the card links to the detail page as usual (13.7).

**Přesunuto – card:** the event is shown at its **new** date (start/end hold the new
date, so it sorts and groups by it), with an orange "Přesunuto" tag (orange tint /
`#8A4B00`) as the first tag and the note line above. Everything else is a normal card.

**A dropped meeting in a series:** the card stays normal; only the "Změna:" note line
is added. The calendar (16) leaves out that meeting's entry or shows it as cancelled.

**Elsewhere on the site:**
- Homepage Aktuality (4.4): the same rules; a cancelled event keeps its place until its date, with the "Zrušeno" tag and the grey struck date block.
- "Tento týden" (4.3a) and the Kalendář (16): the event stays in its day, its title struck through and prefixed with a small "zrušeno" label in ink-2; it never counts towards "+N další". A postponed event appears only on its new date.
- Archiv (12): a cancelled event shows "Zrušeno" (grey surface chip) next to its title instead of nothing.
- `.ics` (13.2): the same `UID`, with `STATUS:CANCELLED` and a higher `SEQUENCE`, so calendar apps that imported the event mark it as cancelled. For přesunuto, the same `UID` with the new date.
- Google Calendar (Události): don't delete the event; prefix its title with "Zrušeno: ". The website treats that prefix as the cancelled status (16.4).
- Screen readers don't announce strike-through, so the "Zrušeno" tag and the note line must always be present as text.

## 12. Archiv aktualit (`/aktuality/archiv`)

Mockups: `mockups/Archiv-*`. A compact, searchable list of finished events. It
replaces the old archive with its "Vytvořeno" dropdown and `takeCount` /
`archived=1` parameters.

### 12.1 Structure

1. Breadcrumb `Úvod › Aktuality › Archiv`, H1 "Archiv aktualit" (32 / 42 / 52 px) with the magenta shard, one-line intro "Proběhlé akce, pozvánky a plakáty farnosti."
2. **Search and year filter.** Mobile: stacked. Tablet: one surface panel with the search box and the year buttons side by side. Desktop: a **left side panel** (`flex: 1 1 280px`) next to the list (`flex: 999 1 600px`), with "Zpět na aktuality" at its bottom.
3. Result count ("Zobrazeno 21 akcí"; search: "Nalezena jedna akce" / "Nalezeny 3 akce" (2–4) / "Nalezeno 5 akcí" (0 and 5+), on a year page "Nalezeny 3 akce v roce 2024", with more to load "Nalezeno 25 akcí, zobrazeno prvních 20"; the same forms with "Zobrazen-", `aria-live="polite"`) and, while searching, a "Zrušit hledání" text button.
4. **List grouped by month, newest first** ("Srpen 2026", "Červenec 2026"…; magenta-ink H2 18 / 20 / 22 px).
5. "Načíst starší" (magenta outline) and "Zpět na aktuality".

### 12.2 Search and years

- `<label>` "Hledat v archivu" plus `<input type="search">` (50 px tall, radius 14, border `#7D8A9B`, which meets the 3:1 boundary contrast; magnifier icon inside on the left). Placeholder "např. pouť, koncert, Tišnov".
- Search looks in the **title and place**: on the default page (`/aktuality/archiv/`) **across all years**, on a year page (`/aktuality/archiv/2024/`) **in that year only**, which stays selected.
- **All years are visible** as year buttons, from the newest down to **2019** (where the archive starts), each with its count in a lighter weight ("2024 25"). There is no "Starší" bucket and no hidden years. Active: magenta with white text. Every year, the newest included, has its own page; the default page lists the year of the most recent archived event with no button selected.
- **While searching**, a **"Všechny roky"** button comes first (the default page, selected there), every count is the number of matches ("Všechny roky 12 · 2026 3 · 2025 0 …"), and the buttons keep the search (`/aktuality/archiv/2024/?q=pout`), so a visitor moves between all years and one year without retyping.
  - Mobile: one **horizontally scrolling row** of pills that bleeds to the screen edges (scroll the active pill into view on load).
  - Tablet: pills that wrap onto a second row.
  - Desktop: a full-width vertical list in the sidebar.
- **One year per view:** picking a year shows exactly that year, grouped by month.
- Generate the year list from the data (years with at least one archived event).
- Implement as a GET form plus links: `?q=…`, `?rok=2025`, `?rok=2021`. Without JS, the form submits. With JS, debounce about 250 ms and update the list in place.
- Empty state: "Nic jsme nenašli. Zkuste jiné slovo nebo rok."

### 12.3 Archive row

Each row is **one link** to the event's detail page (the whole row is the target, at least 64 px tall).

| Column | Mobile | Tablet / desktop |
|---|---|---|
| Date | 64 px: date bold ("3. 8.", "2.–6. 4."), time muted below | 96 / 112 px, same content |
| Main | title (16 / 17 / 18 bold), place muted | same |
| Attachment | under the place: file icon + "Plakát PDF" | right-aligned surface chip with icon + type |

Rows are separated by a 1 px `--line` hairline. There are no images in the archive,
to keep it fast and easy to scan.

### 12.4 Paging and data

A year shows its **first 20 events** (newest first, grouped by month) and the count line says
"Zobrazeno 20 z 25 akcí" (while more are left; the genitive "akcí" is always used after "z"). Under the list:
- **"Načíst další"** (magenta outline button) appends the next 20 events of the same year (`?rok=2026&strana=2`, keeps `q`).
- Once the whole year is loaded, the button is replaced by **"Rok 2025 →"**, which opens the previous year from its start (`?rok=2025`) and scrolls to the top of the list. It is not shown on the oldest year (2019).
- Search results page the same way (20 at a time with "Načíst další"); the "Rok 2025 →" button is not shown during a search.
- Changing the year or the search text resets the paging.
The archive uses the same event record as section 11.7. An event appears in the
archive the day after its end date. A manual "archived" flag is no longer needed,
though an admin may still hide an event.

## 13. Detail akce (`/aktuality/<id>`)

Mockups: `mockups/Detail-*`. The example is "Slavnostní mše k jubileu 800 let".
Section colour: magenta. The header's current item stays "Aktuality".

### 13.1 Structure

| Block | Mobile | Tablet | Desktop |
|---|---|---|---|
| Breadcrumb | `Úvod › Aktuality › <title>` | same | same |
| Labels | "Doporučujeme" (only if pinned, magenta tint) + **relative time** ("Za 15 dní", "Zítra", "Dnes", "Právě probíhá", "Další setkání 25. 10.", "Proběhlo"; blue tint) | same | same |
| H1 + lead | 32 px + 18 px lead | 44 + 20 | 56 + 22 (lead max 680 px) |
| "Kdy a kde" panel | full width | left, beside the poster (236×334) | **right column** (`flex: 1 1 360px`), poster (460 px tall) below it |
| O akci / Program / 800 let v datech / Přílohy | stacked | stacked | left column (`flex: 999 1 560px`), text max 700 px |
| Další akce | 3 compact cards + "Všechny aktuality" | 2 cards in a grid | 3 cards, `auto-fit minmax(280px)` |

### 13.2 "Kdy a kde" panel

- Magenta-tint panel with magenta and orange triangles top-right, radius 24 / 28 / 28.
- Rows with icons (magenta-ink): **Kdy** (label muted, value bold) and **Kde** (place bold + "Zobrazit na mapě" link to Mapy.cz with the place as a query).
- **"Přidat do kalendáře"**: magenta filled button, 52 px. It downloads an `.ics` file (`/aktuality/<id>/kalendar.ics`) with title, start/end, place and the page URL; for a series of meetings it contains one `VEVENT` per meeting, each at its own time (11.7). It is **hidden** for a long-term event without a weekly time (there is no date to add), for a cancelled event (13.7) and once the event is over.
- **"Sdílet"**: magenta outline button. It uses `navigator.share()` where available, and otherwise copies the URL and shows "Odkaz je zkopírovaný." (`role="status"`).

### 13.3 Content blocks

- **O akci**: the event's body text (rich text: paragraphs, bold, links, lists). H2 22 / 26 / 28.
- **Program** (optional): an ordered list of rows `time | title + note`, with the time column in magenta-ink, 76 / 100 / 120 px wide.
- **Highlight tiles** (optional, used here as "800 let v datech"): up to 3 tiles, each in one brand tint (green, blue, orange) with its shard top-right, a big number in that colour's ink and a short label. Use them only when the event really has key facts or numbers.
- **Přílohy**: one row per file with the file icon, name and "TYPE · size".
- **Poster**: full poster with `object-fit: contain`, a round magnifier badge bottom-right, and the whole poster is a button that opens the **poster lightbox** (section 21). Under it: "Stáhnout plakát (PNG)" (`download`). Mobile: 240×340, centred. A PDF poster opens in the browser instead.

### 13.4 Data each event needs (in addition to 11.7)

| Field | Notes |
|---|---|
| lead | one sentence under the title |
| body | rich text |
| program[] | time text, title, note (optional) |
| highlights[] | number/short value + label, max 3 (optional) |
| map query | defaults to the place |

Show the relative-time label from the start and end dates and the progress (11.7): before the start "Za N dní" /
"Zítra"; on the day "Právě probíhá" while it runs (a one-day event without a clock time stays "Dnes"), otherwise
"Dnes"; a series between its meetings "Další setkání 25. 10."; a started long-term event "Právě probíhá". After the
event's last day, show "Proběhlo", hide the calendar button, and keep the page reachable from the archive.

### 13.5 SEO and sharing

- `<title>`: "<Event title> – Římskokatolická farnost Kuřim".
- Open Graph image: the poster. Description: the lead.
- Add `schema.org/Event` JSON-LD with name, startDate, endDate, location and image.

### 13.6 Dark theme

The same mapping as sections 10 and 11.8. The green highlight tint `#DDF2E5` maps to `--green-tint` (`#163A2A`).

### 13.7 Cancelled or postponed event

Mockups: `mockups/DetailZruseno-*` (example: "Přednáška o Turínském plátně", route `/aktuality/124`).
The page stays at the same URL.

- **Labels:** only the "Zrušeno" pill (ink fill, white text; dark: `--ink` / `#111923`). "Doporučujeme" and the relative-time label are hidden.
- **Banner** directly under the lead, `role="status"`: magenta-tint fill, 6 px magenta left border, radius 20, padding 16×18 / 18×22 / 20×24.
  - Calendar-with-cross icon in magenta-ink (22 / 24 / 26 px).
  - Title **"Akce byla zrušena"** in magenta-ink, 19 / 21 / 22 px bold.
  - The status note (17–18 px), e.g. "Přednáška se ruší z důvodu nemoci přednášejícího. Náhradní termín oznámíme v aktualitách."
  - "Oznámeno 12. 10. 2026" (15 px, muted): the date the status was set.
  - Dark: `--magenta-tint` fill, `#FF7AA6` title.
- **"Kdy a kde" panel:** `--surface` fill instead of the magenta tint, no corner triangles, icons in ink-2. The date and time are **struck through**. "Přidat do kalendáře" is **hidden**; "Sdílet" stays (people may need to pass the news on).
- **Poster:** shown in greyscale; the lightbox and the download link stay.
- **Program and highlight tiles** are left out in the example; the editor removes them or they can stay as they were.
- **Postponed (přesunuto):** the same banner in orange: orange-tint fill, 6 px orange left border, title "Akce je přesunuta" in `#8A4B00` (dark `#FFC266`), text "Nový termín: sobota 24. 10. 2026 ve 14:00. Původně 17. 10." plus the note. "Kdy a kde" shows the new date normally, with "původně 17. 10." muted below it, and keeps "Přidat do kalendáře".
- SEO: for a cancelled event set `eventStatus: https://schema.org/EventCancelled` (postponed: `EventRescheduled` with `previousStartDate`) in the JSON-LD (13.5).

## 14. Pořad bohoslužeb (`/porad_bohosluzeb`)

Mockups: `mockups/Bohosluzby-*`. Section colour: **blue**. The header's
current item is "Bohoslužby" (blue-tint pill).

### 14.1 Structure

1. Breadcrumb `Úvod › Pořad bohoslužeb`, H1 (32 / 44 / 56 px) with the blue shard.
2. **Ohlášky panel ("Tento týden")** (blue tint, blue and green triangles top-right). See 14.5.
   - Header row: eyebrow "Tento týden", H2 "Ohlášky 27. 9. – 4. 10. 2026" (22 / 28 / 36 px), and a blue button **"Ohlášky v PDF"** (full width on mobile, on the right on larger screens).
   - **Announcement cards**: one column on mobile, two on tablet and desktop.
2a. **"Rozpis bohoslužeb tento týden"** below the panel: the weekly schedule from the PDF table, as a day-by-day list. See 14.6.
3. **"Pravidelné bohoslužby"**: H2, a muted note "Dnes je sobota · změny vždy v ohláškách", day filter (14.2), church cards (14.3).
3a. **Intence – mše na váš úmysl** (full-width card above the Smíření and Křty cards; blue tint, blue corner triangle, radius 24 / 24 / 28):
   - H2 "Intence – mše na váš úmysl"; text "Úmysl, na který bude mše svatá sloužena, si můžete nechat zapsat **po každé mši svaté** v sakristii." and "Mše svatá je nejlepší způsob, jak na oltář položit svůj dík i prosbu."
   - H3 "Za co můžete prosit nebo děkovat" with pills (white fill, blue ink, 14 px bold): poděkování za výročí · za zemřelé · za zdraví · za Boží požehnání · v těžké situaci · o dar Ducha svatého.
   - Muted note: "Připadne-li na den mše s intencí pohřeb, mše s vaší intencí se slouží dál."
   - Link "Intence na tento týden najdete v rozpisu bohoslužeb ↑" to the weekly schedule (14.6).
   - Desktop: text left, pills and note right (two equal columns). Tablet and mobile: one column.
   - To confirm with the parish: where intentions are written ("v sakristii" or at the fara) and the wording of the funeral note.
4. **Svátost smíření**: "Půl hodiny před každou mší svatou je možnost přistoupit ke svátosti smíření."
5. **Křty**: "Křty bývají druhou neděli v měsíci v 9:30. Termín si domluvte na faře." plus a link to Kontakty.
6. **Kalendář farnosti**: link to `/kalendar`. Mobile and tablet: outline button. Desktop: a third card beside Smíření and Křty.

### 14.2 Day filter

- Chips: `Celý týden · Po · Út · St · Čt · Pá · So · Ne`. Default: Celý týden.
- Active: blue fill, white text. **Today's chip** has a blue border and `title="dnes"`.
- Mobile: horizontally scrollable. Tablet and desktop: wrapping.
- Filtering is client-side only (all data is on the page). Without JS, the full week shows.

### 14.3 Church card

- One card per church, each with its **own logo colour** as a 6 px top border:
  - Kuřim (Chrám Páně sv. Maří Magdaleny): blue;
  - Moravské Knínice (Chrám Páně sv. Markéty): green;
  - Jinačovice: orange.
- Header: place as H3, the church name in muted, and a 44 px map button on the right (church tint background, Mapy.cz link).
- Body: one block per weekday that has services (Po → Ne). Each block has:
  - the day name in the church's ink colour, plus a "dnes" pill in the church colour when it is today; today's block also gets the church tint as background;
  - rows of `time (bold) | title`, with an optional muted note ("s katechezí pro děti (ve školním roce)") and an optional orange-tint tag ("1. pátek v měsíci", "1. sobota v měsíci").
- Empty states: Jinačovice always shows "Bohoslužby dle domluvy na faře.". A church with nothing on the filtered day shows "Tento den zde není bohoslužba."
- Grid: one column on mobile; `auto-fit, minmax(340px)` on larger screens (2 columns on tablet, 3 on desktop), `align-items: start`.

### 14.4 Data

| Data | Notes |
|---|---|
| churches[] | name, place, colour (blue/green/orange), map query |
| regular services[] | church, weekday, time, title, note, rule: `every` / `first-in-month` |
| this week | ohlášky PDF + its date range, list of changes (date + text), this week's confession times |
| sacrament notes | smíření text, křty text, intence text (intro, reasons as pills, note) |

The homepage "next mass" countdown (section 5) uses the same regular services plus
this week's changes. One data source feeds both pages.

### 14.5 Ohlášky (announcements)

The text that used to exist only under the table in the weekly PDF is published on
the page, word for word.

- One **white card** per announcement (radius 18, padding 18) with a **category label** (13 px pill with an icon) and the text. Key times in the text may be bold.
- Categories (chosen by the editor), each with its own label colour:

| Category | Label | Card |
|---|---|---|
| `zmena` – **Změna bohoslužeb** | orange tint / `#8A4B00`, warning icon | **2 px orange border**, always sorted first |
| `smireni` – **Svátost smíření** | blue tint / blue ink, clock icon | plain |
| `pozvanka` – **Pozvánka** | magenta tint / magenta ink, building icon | plain; optional link "Více v aktualitách →" to the related Aktuality item; e-mails in the text are `mailto:` links |
| `podekovani` – **Poděkování** | green tint / green ink, heart icon | plain |
| `info` – **Oznámení** (generic) | surface / ink-2 | plain |

- Order: changes first, then the order the editor entered.

### 14.6 Weekly schedule ("Rozpis bohoslužeb tento týden")

- H2 plus a text button on the right: **"Zobrazit celý týden (+N dní)"** / **"Skrýt proběhlé dny"** (`aria-expanded`). By default **only today and the coming days are shown**; past days appear dimmed (opacity 0.6) once expanded. When the whole week has passed, everything shows.
- A white list box with one row per day, separated by hairlines:
  - **Day column** (64 / 100 / 140 px): "Ne 4. 10." in bold, blue for Sundays and solemnities; today gets the blue tint background and a "dnes" pill.
  - **Feast line** (13 px bold, magenta-ink for Sundays, muted otherwise): "27. neděle v mezidobí", "sv. Václav"…
  - **Service rows**: time (bold) | place (muted) | text ("Mše sv. – za …", "Adorace", "Pohřeb – …"). On mobile the text wraps onto its own line under time and place. Changed services get an orange **"změna"** tag; a mass moved to another time of its day and church gets the same tag reading **"přesunuto z 8:00"** (the regular time it comes from; "ze" before 2, 3, 4, 7 and 17 o'clock).
- **Privacy:** the PDF's mass intentions and funeral notices name private people. The mockups show `[úmysl]` / `[jméno]` instead. **The parish should decide** whether names are published on the website (searchable and indexed forever) or only in the PDF. The data model should support a "show on web" flag per row.

### 14.7 Data for ohlášky

Enter ohlášky as **structured content**, one record per week, instead of uploading only a PDF:

| Field | Notes |
|---|---|
| week range | from/to dates; it drives the "Tento týden" title and the homepage note. A sheet longer than 8 days (two weeks around holidays) drops the week wording: eyebrow "Aktuálně", "Rozpis bohoslužeb", "Zobrazit celé období (+N dní)", "Ohlášky 4. 10. – 18. 10." |
| days[] | date, feast (text), Sunday/solemnity flag |
| rows[] | day, time, place, text, `changed` flag, `public` flag |
| announcements[] | category (14.5), text (rich text: bold, links), optional related Aktuality item |
| pdf | optional upload, or generated from the same data |

The regular-schedule exceptions (14.4), the homepage next-mass countdown and the
calendar should all read from these rows, so a change is entered only once.

## 15. Kontakty (`/kontakty`)

Mockups: `mockups/Kontakty-*`. Section colour: **blue**. The header's current item is "Kontakty".

### 15.1 Blocks

| Block | Content |
|---|---|
| **Fara** (blue tint, blue and green triangles) | eyebrow "Fara", H2 "Římskokatolická farnost Kuřim", `<address>` Křížkovského 55/5, 664 34 Kuřim; buttons **Zavolat** (`tel:+420723661146`, filled) and **Napsat e-mail** (outline); map (placeholder; production: a static map image or Mapy.cz embed, lazy-loaded) with the link "Navigovat na Mapy.cz →" |
| **Úřední hodiny** | live **status line** (see 15.2); rows Pondělí 9:00–10:00 · Čtvrtek 19:00–20:00 (note "mimo letní prázdniny") · Jindy dle domluvy; today's row gets the blue tint |
| **Duchovní správce** | round photo 88 px (placeholder), PhDr. ThLic. Ing. Jaroslav Filka, "duchovní správce farnosti"; `<dl>` Mobil 723 661 146 · E-mail fara.kurim@seznam.cz, all as links |
| **Kostely a kaple** | 4 rows, one per village of the parish, each a link to Mapy.cz: colour bar (Kuřim blue, Moravské Knínice green, Jinačovice orange, Česká magenta), village bold, building muted, "Mapa →"; then "Pořad bohoslužeb →". Kuřim: kostel sv. Maří Magdaleny; Moravské Knínice: kostel sv. Markéty; Jinačovice: **kaple sv. Máří Magdaleny** (bohoslužby dle domluvy); Česká: **kaple Panny Marie Růžencové**. Under the Kuřim and Moravské Knínice rows, an indented list of their **other chapels** (40 px rows, a small ring in the village colour, the chapel name, and "Katalog ↗" linking to its page in the diocese catalogue katalog.biskupstvi.cz): Kuřim – kaple Panny Marie Bolestné, kaple sv. Jana Nepomuckého; Moravské Knínice – kaple sv. Cyrila a Metoděje, kaple sv. Jana Nepomuckého. |
| **Podpora farnosti** (orange tint, orange triangle) | "Bankovní účet farnosti", **247704317/0300** at 24 px, button **Zkopírovat** that switches to "Zkopírováno" (Clipboard API, `aria-live`); the button sits on its own line under the number, with a fixed minimum width of about 168 px so the label change never re-wraps it (see 22.2) |
| **Sledujte nás** | Facebook, Instagram, Linktree buttons (**URLs to fill in**), then "Náměty a chyby na webu: Ondřej Planer, oplaner4@gmail.com" |

### 15.2 Office status line

The status is computed from the office-hours data and the current time (Europe/Prague):

- inside office hours: green tint, green dot, "Kancelář je právě otevřená (do 10:00)."
- an office day before opening: "Dnes otevřeno 9:00–10:00."
- an office day after closing: "Dnešní úřední hodiny už skončily."
- other days: "Dnes nejsou úřední hodiny. Zavolejte nebo napište, domluvíme se."

Holidays ("mimo letní prázdniny") need a date range in the data, so the status doesn't
claim the office is open in July and August. Render the status server-side and refresh it with JS.

### 15.3 Layout

| | Mobile | Tablet | Desktop |
|---|---|---|---|
| Order | Fara, Úřední hodiny, Duchovní správce, Kostely, Podpora, Sledujte nás | Fara full width; then Hodiny + Správce side by side; then Kostely + Podpora; Sledujte nás full width | Row 1: Fara (`flex: 999 1 560px`, map 300 px tall) with Správce + Hodiny stacked in the right column (`flex: 1 1 400px`); row 2: Kostely · Podpora · Sledujte nás (`auto-fit minmax(340px)`) |
| Map height | 180 | 200 | 300 |

Add `schema.org/Church` or `PlaceOfWorship` JSON-LD with address, phone, e-mail and
`openingHoursSpecification`.

### 15.4 Not designed yet

The current site has no information about křty (beyond the date), svatby, pohřby or
visits to the sick. If the parish wants a "S čím vám pomůžeme" section, it needs that
copy first.

## 16. Kalendář (`/kalendar`)

Mockups: `mockups/Kalendar-*`. Replaces the current page, which only links to two
Google Calendars. The new page shows both calendars on the site. It is not a menu
item (see 4.1); it is reached from the homepage week calendar ("Celý kalendář"),
the Bohoslužby page and other in-page links. Section colour: **blue**, with
**magenta** for events.

### 16.1 Two calendars, two colours

| Calendar (Google) | Colour | Shown as |
|---|---|---|
| **Bohoslužby** (masses, adoration) | blue `#1D71B7` | calendar name "Bohoslužby", counted as "3× mše" in the grid |
| **Události** | magenta `#D60B51` | "Události" / "Akce", event titles shown as labels in the grid |

### 16.2 Structure

1. Breadcrumb `Úvod › Kalendář`, H1 "Kalendář", lead "Bohoslužby i farní akce na jednom místě. Klepněte na den a uvidíte program."
2. **Toolbar**:
   - previous/next month buttons (44 px, `aria-label`), month label as H2 (`aria-live="polite"`), and a "Dnes" button;
   - two **filter toggles** (`aria-pressed`): "Bohoslužby" (blue outline, filled when on) and "Události" (magenta), both on by default.
3. **Month grid**, weeks starting Monday, with Po–Ne headers:
   - **Mobile** (52 px cells): the day number plus up to two dots, blue for services and magenta for events.
   - **Tablet / desktop** (104 / 118 px cells): the day number, event labels (magenta tint, ellipsis) and "3× mše" at the bottom in blue-ink. **Overflow rule (as implemented):** with 1–2 events, show all of them; with **3 or more**, show the first event and a **"+N další"** label styled exactly like an event label (same tint, radius and size). A cell never shows more than two labels, so all cells keep the same height. The full list is in the day detail.
   - Days outside the month use `--surface` and muted text. **Today** has a 2 px blue border. The **selected day** is filled blue with white text; its event labels turn white with `#8F0634` text.
   - Each cell is a `<button>` with a full `aria-label` ("18. října, 2 bohoslužby, 1 akce") and `aria-pressed` for the selected day.
4. **Day detail** (surface panel): the heading "Dnes · Sobota 3. října" / "Zítra · …" / "Neděle 18. října". One row per item: colour bar, time ("celý den" first), title (a link when there is a detail page), "place · Bohoslužba/Akce". Empty: "V tento den není v kalendáři nic."
5. **"Kalendář v telefonu"** (blue tint): a two-step subscribe picker – choose the calendar app, then "+ Bohoslužby" (blue) and "+ Události" (magenta) – plus a link to the regular schedule. See 16.6.

| | Mobile | Tablet | Desktop |
|---|---|---|---|
| Layout | toolbar, grid, day detail, subscribe (stacked) | toolbar, grid full width, day detail full width, then **subscribe as a full-width strip** | toolbar; grid (`flex: 999 1 640px`) beside the day detail (`flex: 1 1 340px`); **subscribe as a full-width strip under both** |

### 16.3 Behaviour

- Clicking a day selects it and updates the day detail. Clicking a day from the previous or next month also switches the month.
- The filters hide or show a calendar in the grid, the day detail and the counts.
- Without JS, render the current month and today's detail server-side. Month links use `?mesic=2026-11` and the day uses `?den=2026-10-18`, so every view has a shareable URL.
- Keyboard: arrow keys move between days (roving tabindex), Enter selects, PageUp/PageDown change the month.

### 16.4 Data

- Read both Google Calendars **server-side** with the Google Calendar API (`events.list`, `singleEvents=true`, `timeMin`/`timeMax` for the visible range), and cache for about 15 minutes. One shared module feeds this page, the homepage week calendar (4.3a) and ideally the next-mass countdown (5).
- Recurring masses should live in Google Calendar as recurring events, with one-off changes (like 4. 10.) as exceptions. The website then has nothing to hard-code.
- The mockups generate October 2026 from the regular schedule and the Aktuality events. Things to confirm with the parish:
  - **First Friday:** the 18:15 (Kuřim) and 17:00 (Moravské Knínice) masses are assumed to **replace** the usual Friday times.
  - **Manželské večery:** the 7 meetings are drawn on the Sundays 11. 10. – 22. 11.; in production they come from the event's list of meeting dates (11.7), each shown as its own calendar entry.
  - **Jubilee and Hubertská masses:** both are drawn as events that replace the regular 9:30 Sunday mass.
- An event of the Události calendar links to its detail page (section 13) when its description holds the page's URL.
- The release keeps Události in line with the event records: it adds a missing event, links an existing one by pasting the page URL into its description, prefixes a cancelled one with "Zrušeno: " (and removes it again), and moves a moved one. It never deletes an event. Events without a page stay the parish's.
- **Cancelled events** (11.9): a Google event with `status: cancelled` (a deleted single instance of a recurring event) is left out. An event whose title starts with "Zrušeno: " is shown struck through with the "zrušeno" label; the prefix is not repeated in the title.

### 16.5 Dark theme

Same mapping as section 10. Cell background `--raised` (`#1F2B3D`), days outside the
month `--surface`, selected day stays blue.

### 16.6 "Kalendář v telefonu" (subscribing in any calendar app)

The same block wherever a subscribe offer appears (Kalendář page; reuse it elsewhere if needed).

1. Lead: "Přidejte si naše kalendáře do telefonu nebo počítače. Aktualizují se samy."
2. **"Kde máte kalendář?"** – a `role="group"` of five 44 px pills (`aria-pressed`, one selected): **Google Kalendář · iPhone / Mac · Outlook.com · Outlook (práce, škola) · Jiná aplikace**. Selected: blue fill, white text; others white (`--raised` in dark) with a `#D3E4F3` (dark `#24405E`) border. Mobile: one horizontal scrolling row bleeding to the panel edges; tablet/desktop: wrapping.
   - **Pre-selection** by device: Android and ChromeOS → Google; iOS and macOS → iPhone / Mac; Windows → Outlook.com; otherwise Google. The visitor's choice is remembered in `localStorage` and wins over the guess. (The mockups preselect Google on mobile, iPhone / Mac on tablet and Outlook.com on desktop, to show the states.)
3. For the first four apps: the two buttons **"+ Bohoslužby"** / **"+ Události"** with the app's links, and a one-line hint under them (14 px, muted):

| App | Link | Hint | Opens |
|---|---|---|---|
| Google Kalendář | `https://calendar.google.com/calendar/r?cid=<calendar ID, URL-encoded>` | "Otevře Google Kalendář v prohlížeči – přidání jen potvrďte. Do telefonu se kalendář dostane sám." | new tab |
| iPhone / Mac | `webcal://calendar.google.com/calendar/ical/<ID>/public/basic.ics` | "Otevře aplikaci Kalendář a zeptá se, zda kalendář odebírat." | same tab (hands over to the app) |
| Outlook.com | `https://outlook.live.com/calendar/0/addfromweb?url=<encoded feed>&name=<encoded name>` | "Otevře Outlook.com s předvyplněným kalendářem (osobní účty)." | new tab |
| Outlook (práce, škola) | `https://outlook.office.com/calendar/0/addfromweb?url=<encoded feed>&name=<encoded name>` | "Pro pracovní a školní účty Microsoft 365." | new tab |

   The `webcal://` link also suits classic Outlook on Windows. **Test the Google `cid` link** with both calendars before launch (it is the common pattern, but not documented by Google).
4. **Jiná aplikace:** instead of the buttons, one white box per calendar: a colour dot + name as the `<label>`, a read-only `<input>` with the feed URL (`https://…/public/basic.ics`, 13 px), and the copy button "Zkopírovat odkaz" → "Zkopírováno" on its own line (min-width 190 px; the rule in 22.2). Under them: "V aplikaci zvolte **Přidat kalendář z adresy URL** (nebo „Odebírat kalendář") a vložte odkaz."
- **Layout:** on tablet and desktop the block is a full-width strip under the calendar (see 16.2): the pills on one line, the two buttons (natural width, at least 190 px, not stretched) with the hint beside them, and for "Jiná aplikace" the two feed boxes side by side. On mobile everything stacks and the buttons share the width.
5. A muted note at the end: "Změny se v aplikaci mohou projevit až za několik hodin." (subscribed calendars refresh on the app's schedule: Google up to about a day, Outlook a few hours).
6. **Without JS:** render the pills as a plain list inside `<details>` "Všechny možnosti" with all links of both calendars.

**Data:** keep one config entry per calendar – Google calendar ID and display name:

| Calendar | ID | Name in links |
|---|---|---|
| Bohoslužby | `hho1ik2s8pu7742kv6eojt0tno@group.calendar.google.com` | Bohoslužby |
| Události | `04gtmq4vqvu2jg624uiu2o0d18@group.calendar.google.com` | Události |

Build every link from it (feed = `https://calendar.google.com/calendar/ical/` + encoded ID + `/public/basic.ics`; the Outlook `url` parameter is the encoded feed, so `%40` becomes `%2540`). The mockups' script block builds them the same way.

## 17. Petrklíč – aktuální číslo (`/petrklic/aktualni`)

Mockups: `mockups/Petrklic-*`. Section colour: **orange**. The header's current item is
"Petrklíč" (orange tint `#FFF3E0`, orange ink `#A85800`; dark `#33240F` / `#FFB547`).

### 17.1 Structure

1. Breadcrumb `Úvod › Petrklíč`, H1 "Petrklíč" with the orange shard, lead "Zpravodaj Římskokatolické farnosti Kuřim. Vychází čtyřikrát ročně."
2. **Current issue panel** (orange tint, orange and green triangles bottom-right):
   - **Cover** (A4 ratio, white, orange-tinted shadow): 200×283 on mobile (centred), 240×340 on tablet, 300×424 on desktop. Production: an image of PDF page 1.
   - Eyebrow "Aktuální číslo", H2 "Petrklíč 1/2026" (30 / 40 / 56 px), "Ročník XXI · vydání 1", one-line intro.
   - Buttons: **"Číst online"** (orange fill, dark text; opens the PDF in the browser) and **"Stáhnout PDF"** (orange outline, `download`). Full width on mobile.
3. **"Listujte přímo zde"** (tablet and desktop only): an embedded page viewer (pdf.js or pre-rendered page images) with prev/next buttons and "Strana 1 / 16" (`aria-live`). Desktop shows a two-page spread after the cover ("Strany 2–3 / 16"); tablet shows one page. Link "Otevřít na celou obrazovku →". Mobile skips the viewer and uses "Číst online".
4. **Předchozí čísla**: the last 4 issues as cover tiles with "4/2025 · ročník XX". Mobile: horizontal scroll of 140 px tiles. Tablet and desktop: 4 columns. Link "Celý archiv →".
5. **Napište do Petrklíče** (blue tint): "Články a příspěvky do zpravodaje posílejte e-mailem redakci." plus a button `mailto:petrklic.kurim@gmail.com`.
6. **Redakce** (surface): editor names as pills (Jana Kolaříková, Dáša Montagová, Eva Ryšavá, Jaroslav Filka, Martin Strašák) and "Grafika obálky: Pája Polášková".

On tablet and desktop, blocks 5 and 6 sit side by side.

## 18. Archiv Petrklíče (`/petrklic/archiv`)

Mockups: `mockups/PetrklicArchiv-*`. Replaces the old table (Název / Rok / Vydání /
Ročník / Akce, with 10/20/50/100 paging).

### 18.1 Structure

1. Breadcrumb `Úvod › Petrklíč › Archiv Petrklíče`, H1, lead "Všechna čísla zpravodaje ke stažení ve formátu PDF."
2. **Year chips**: Vše · 2026 · 2025 · …, with an orange active state and dark text. Mobile: scrollable row. Implement as links `?rok=2025`.
3. **One block per year** (newest first), separated by a hairline:
   - Year as H2 (20 / 24 / 32 px) plus "ročník XX" muted. On desktop the year sits in a 200 px left column next to the covers; on smaller screens it sits above them.
   - **Issue tiles** (2 columns on mobile, 4 on tablet and desktop): the cover (A4 ratio, link to read), then the label "1/2026" with an orange **"nové"** pill for the current issue, and a 44 px **download** button (`aria-label` "Stáhnout Petrklíč 1/2026 (PDF)").
   - Placeholder covers are tinted by issue number (1 green, 2 blue, 3 orange, 4 magenta). Real covers replace them.
4. "Načíst starší ročníky" (loads the next 5 years) and a link back to "Aktuální číslo".

### 18.2 Data

| Field | Notes |
|---|---|
| year, issue number | "1/2026" is built from these |
| volume (ročník) | Roman numeral, or computed: year − 2005 |
| pdf | file |
| cover | image, generated from PDF page 1 on upload (about 600 px wide, WebP) |
| page count | for the viewer label |
| published at | date; the newest issue is "aktuální" |

The homepage Petrklíč card (4.6) shows the newest issue's cover and links to
`/petrklic/aktualni`. "Archiv starších čísel" links to `/petrklic/archiv`.

## 19. Fotogalerie (`/fotogalerie`)

Mockups: `mockups/Fotogalerie-*`. Section colour: **green**. The header's current item is
"Fotogalerie" (green tint `#DDF2E5`, green ink `#17784A`; dark `#163A2A` / `#5FD394`).

### 19.1 Structure

1. Breadcrumb `Úvod › Fotogalerie`, H1 "Fotogalerie" with the green shard, lead "Fotografie z farních akcí. Starší alba najdete na Zonerama."
2. **One block per album** (newest first), separated by a hairline:
   - date as a green-tint pill, H2 album title (22 / 24 / 28 px), "12 fotografií" muted, and the link "Otevřít album →" on the right (Zonerama album URL).
   - a **photo strip carousel**: 1 photo visible on mobile, 2 on tablet, 3 on desktop (4:3, radius 16–20). Under it: prev/next 48 px round outline buttons and the counter "1–3 / 12" (`aria-live`). The arrows move by one page and wrap around; autoplay turns a page every 6 s while the strip is on screen and the lightbox is closed (rules in section 5). Each photo opens the **photo lightbox** (section 21) at that photo; "Otevřít album →" still links to Zonerama.
   - Implement as a scroll-snap track (`scroll-snap-type: x mandatory`) with the buttons scrolling by one page width; it then also works by swipe.
3. **"Další alba"** panel (green tint, green corner triangle): "Všechna starší alba farnosti jsou na Zonerama." and a green button **"Více fotogalerií na Zonerama"** with an external-link icon. In the light theme the button is `#17784A` with white text; in dark it is `#5FD394` with **dark text `#111923`** (never white on light green).

Show the 4–6 newest albums on the page; older ones live on Zonerama.

### 19.2 Data

| Field | Notes |
|---|---|
| album title, date | from Zonerama, cached about 1 h |
| photo count | for "12 fotografií" and the counter |
| photos | URLs in two sizes (thumbnail for the strip and lightbox thumbnails, large – about 1600 px – for the lightbox) and alt text (album title + "fotografie N") |
| album URL | Zonerama link for "Otevřít album" |

Photos open in the lightbox described in section 21.

### 19.3 Dark theme

Same token mapping as section 10. Placeholder tints become dark tints; the
Zonerama button uses dark text as noted above.

## 20. Secondary navigation ("Více" menu) and sitemap footer

Replaces the old site's sidebar, which listed about 30 pages on every page. The
new design has **no permanent sidebar**. Secondary pages are reached in three places:
the **"Více" menu** in the header, the **sitemap footer** on every page, and in-page links.

### 20.1 Groups (shared by the menu and the footer)

The old sidebar groups were regrouped. The old "Úvod" group duplicated the main menu,
and Historie, Pastorační rada and Společenství mladých each held only 1–2 links.

| Group (shard colour) | Links |
|---|---|
| **Farnost** (blue) | Kalendář `/kalendar` · Finanční podpora `/financni_podpora/aktualne` · Pastorační rada – členové `/pastoracni_rada/clenove` · Zápisy pastorační rady `/pastoracni_rada/zapisy` · Kronika farnosti `/kronika_prehled_udalosti` · Kněží – rodáci `/knezi_rodaci` · Odkazy `/odkazy` |
| **Život ve farnosti** (green) | Schola `/aktivity/schola` · Chrámový sbor `/aktivity/chramovy_sbor` · Katecheze pro děti `/aktivity/katecheze_pro_deti` · Výuka náboženství `/vyuka_nabozenstvi` · Společenství mladých `/aktivity/spolecenstvi_mladych` · Betlémy `/betlemy` (section 30) · Seznam aktivit `/aktivity` |
| **Tábor** (magenta) | O táboru `/farni_tabor/informace` · Vedoucí `/farni_tabor/vedouci` · Kontakt `/farni_tabor/kontakt` · Ročníky `/farni_tabor/rocniky` (section 29). "Tábor 2027" is added as the first link once its page exists; there is no link to past years' pages. |
| **Petrklíč a archivy** (orange) | Petrklíč – aktuální číslo `/petrklic/aktualni` · Archiv Petrklíče `/petrklic/archiv` · Archiv aktualit `/aktuality/archiv` |

The main menu items (Úvod, Aktuality, Bohoslužby, Fotogalerie, Kontakty)
are not repeated in the groups. The seasonal item (4.1a) is the exception: Petrklíč,
Betlémy and the Tábor pages always keep their group links, whatever the main menu shows. Keep the groups in **one data structure** (config or CMS)
that both the menu and the footer render from.
Group headings: a 12×16 shard in the group colour plus the bold name. Links use body
text colour, 40 px rows in the menu and 36 px in the footer.

### 20.2 "Více" menu

- **Desktop:** a text button **"Více"** with the hamburger icon, after "Kontakty" and before
  the "Ohlášky" button (`aria-expanded`, `aria-controls="vice-menu"`, blue-tint background when open).
  It opens a **full-width panel** under the header stripe: white, 1 px bottom border,
  4 group columns at content width, padding 28 / 36 px. Production: an overlay over the page
  (`position: absolute`, with a subtle shadow). Close on Esc, on a click outside and on a second click;
  return focus to the button. (The mockups push content down only because they are static.)
- **Tablet:** the existing hamburger drawer (main items as a 3-column grid of tiles) gets the
  4 groups in 4 columns under a hairline.
- **Mobile:** the drawer lists the main items, then the label "DALŠÍ STRÁNKY" and the 4 groups as
  **accordions** (`<details>/<summary>`: 52 px row, shard + name, chevron that rotates when open).
  All accordions are collapsed by default; the one containing the current page is open.
- The hamburger button gets `aria-expanded` as well.
- **Current page:** mark the link with `aria-current="page"` and the group's ink colour, bold.

### 20.3 Sitemap footer (every page)

- Stripe on top, `--surface` background, as before.
- Directly under the stripe: the **"Slovo na dnešek" quote card** (20.5).
- **Brand block:** logo + "Římskokatolická farnost Kuřim", the address "Křížkovského 55/5, 664 34 Kuřim",
  "Obce farnosti:" with links to Kuřim, Moravské Knínice, Jinačovice and Česká (the municipal websites),
  the bank account, and the link "Virtuální prohlídka kostela". (Vira.cz is linked from the quote card, 20.5.)
- **Sitemap** (`<nav aria-label="Mapa webu">`) with the 4 groups:
  desktop, brand block left (1.25 fr) + 4 columns (3.75 fr), gap 48;
  tablet, brand block above + 4 columns; mobile, brand block above + the groups as **accordions**
  (same component as the drawer).
- Bottom line (13 px, muted): "© 2026 Římskokatolická farnost Kuřim" and the links "Ochrana osobních údajů" (`/ochrana-osobnich-udaju`)
  and "Kontakty a úřední hodiny" (gap 20, wrapping).

### 20.4 Dark theme

Same token mapping as section 10. The open "Více" button uses the dark blue tint `#172A40`.

### 20.5 "Slovo na dnešek" (Bible quote)

Replaces the Bible quote at the bottom of the old sidebar. It sits at the **top of the
footer on every page**, so it is visible everywhere without competing with page content.

**Look**
- A white card (`--raised` in dark), radius 24, a green corner triangle top-right. Padding 24/20 (mobile), 28/32 (tablet), 32/48 (desktop). Desktop: at content width.
- Label row: book icon + "SLOVO NA DNEŠEK" (13 px, bold, uppercase, green ink `#17784A`).
- The verse: Oxygen **300**, 19 / 22 / 26 px, line height 1.45, max-width 820 px.
- Under it: the reference (bold, green ink, e.g. "Žalm 118,24") and on the right the link **"Zdroj: www.vira.cz"** with an external-link icon.
- The mockups use Žalm 118,24 as a sample.

**Source: the vira.cz widget** ([documentation](https://www.vira.cz/servis-pro-vas/sluzby-pro-webmastery/zobrazeni-biblickeho-citatu))
- Free; the verse **changes daily**. Attribution to **www.vira.cz** with a link is a **condition of use**, which is why the card shows "Zdroj: www.vira.cz".
- Use the **server-side** variant (the one vira.cz recommends): fetch `https://www.vira.cz/biblicky-citat.php` on the server, **cache it until midnight**, and fall back to the last cached verse if vira.cz is down. Do not use the JS or iframe variant (third-party script, layout shift, iframe can't be styled).
- **Do not load their stylesheet** (`/styly/biblicky-citat.css`). Style the returned HTML with our CSS through its IDs:

| vira.cz element | Our role |
|---|---|
| `#biblicky-citat` | the card wrapper (`figure`) |
| `#biblicky-citat-na-dnesni-den` | the label row (replace the text with "Slovo na dnešek" or hide it and use ours) |
| `#biblicky-citat-text` | the verse (style as the blockquote above) |
| `#biblicky-citat-citace` | the reference (bold, green ink) |
| `#biblicky-citat-odkaz` | the attribution link to www.vira.cz (keep it visible) |

- Cleaner alternative: parse the fetched HTML on the server and render our own markup (`figure` › `blockquote` + `figcaption` › `cite` + link), keeping the www.vira.cz link.
- The `?bg=1` parameter (dark background variant) is not needed: our CSS handles the dark theme.
- The response is UTF-8 by default.

## 21. Lightbox (photos and posters)

One shared full-screen viewer, used in three places:
- **Fotogalerie** (section 19): tapping a photo in an album strip opens that album at that photo.
- **Event posters**: the poster on Detail akce (13.3) and **image** attachments ("Plakát JPG/PNG") in Aktuality and Archiv aktualit. PDF attachments keep opening in the browser's PDF viewer.
- **Tábor – Vedoucí** (29.3): a team member's photo opens the team's photos at that person.
Not used for the homepage carousels.

Mockups: `mockups/Lightbox-Foto-*` and `mockups/Lightbox-Plakat-*` (the open state at 390×844, 834×1112 and 1440×900).
Production: a native `<dialog>` opened with `showModal()`, over the page.

### 21.1 Look (the same in the light and dark theme)
- Background `#0B1118` (near-black, about 96 % opaque over the page), white text, secondary text `#C3CCD8`, hints `#9AA6B5`.
- Round translucent buttons (`rgba(255,255,255,0.14)`, white icon): close 48 px, prev/next 56 px.
- **Top bar:** counter "3 / 12" (bold, `aria-live`) and the album title (muted, one line, ellipsis) on the left; on the right the **close** button ("Zavřít (Esc)"), and for photos "Album na Zonerama ↗" (desktop/tablet: a pill with text; mobile: an icon button).
- **Stage:** the image fitted with `object-fit: contain` (max 1040 px wide on desktop, 760 on tablet, full width on mobile).

### 21.2 Photos
- Desktop / tablet: prev/next buttons on the sides of the image; under it the caption "20. září 2026 · album title". Desktop adds a **thumbnail strip** (72×54, the current one with a white 2 px border, the others at 60 % opacity), centred on the current photo.
- Mobile: the image spans the width; under it a row "‹  date  ›" with 56 px buttons and the hint "Přejeďte prstem pro další fotografii".
- Navigation: buttons, ← / → keys, swipe; it wraps around at both ends. Preload the next and previous image.
- Update the URL hash (`#foto-3`) so the back button closes the lightbox and a link can open a specific photo.

### 21.3 Posters
- Top bar: "Plakát" and the event title; close button.
- Stage scrolls when zoomed (`overflow: auto`, drag to pan on desktop).
- Bottom toolbar: **−**, a zoom label button ("Celý" = fit to screen; then "150 %", "200 %", "300 %"; clicking it resets), **+**, and a white **"Stáhnout (PNG)"** button (`download`).
- Hints: mobile/tablet "Přibližte dvěma prsty nebo dvojitým klepnutím"; desktop "Kolečko myši nebo +/− přiblíží, tažením posunete".
- Pinch-zoom and double-tap must work on touch devices (do not block them with `touch-action: none` on the image).
- `alt` of the poster: the event title, date, time and place (the poster is often the only source of this info).

### 21.4 Accessibility and behaviour
- `role="dialog"`, `aria-modal="true"`, `aria-label` ("Fotografie z alba …" / "Plakát: …"). Focus moves to the close button on open, is trapped inside, and returns to the photo/poster that opened it.
- Close with Esc, the close button, the browser back button, and a click on the dark background outside the image.
- Lock page scroll while open. Under `prefers-reduced-motion`, no slide or zoom animations.
- Without JS, photos link to the album on Zonerama and posters to the image file, so nothing is lost.

## 22. Finanční podpora (`/financni_podpora/aktualne`)

Mockups: `mockups/Podpora-*`. Section colour: **orange** (the same as "Podpora farnosti" on Kontakty).
Not in the main menu: reached from the "Více" menu / footer (group Farnost) and from Kontakty ("Projekty a další možnosti podpory →").

### 22.1 Structure
1. Breadcrumb, H1 "Finanční podpora", lead "Vaše dary zajišťují chod farnosti, její život a opravy kostelů a fary. Za každý příspěvek děkujeme."
2. **"Jak můžete přispět"** (orange tint panel, orange corner triangle):
   - three ways as icon rows: *Hotově* (na faře nebo v obálce do sbírky), *Při sbírce* (v kostele při bohoslužbách), *Převodem* (s variabilním symbolem projektu). Desktop: 3 columns; tablet/mobile: a list.
   - white account card: "Bankovní účet farnosti", **247704317/0300** (24/28 px), button "Zkopírovat číslo účtu" (→ "Zkopírováno"), note "Bez variabilního symbolu jde dar na běžný chod farnosti."
   - "Na požádání vystavíme potvrzení o daru pro daňové účely. Kontaktujte faru →".
3. **"Projekty 2026"** with "Stav k 30. 6. 2026" on the right. One card per project (desktop 3 columns, tablet/mobile 1 column):
   - place chip with the village colour (Kuřim blue, Moravské Knínice green), H3 title, one-line description of the planned works;
   - **progress**: "57 800 Kč z 664 679 Kč" + percentage (orange-ink) and a 12 px bar (`role="progressbar"`, orange fill on `--surface`). Progress = dary + dotace vs. rozpočet; show at least a 1.5 % sliver so a small amount is still visible;
   - a 2-column `<dl>`: Rozpočet, Dotace, Dary, and Provedené práce when known;
   - payment box (orange tint): "Účet 247704317/0300", **VS 5555**, button "Zkopírovat VS"; on tablet/desktop a **QR Platba** code (96 px, always black on white, also in the dark theme). On mobile no QR (you cannot scan your own screen).
4. **"Další možnosti podpory"** (3 surface cards; tablet 2 columns, mobile stacked):
   - *Pravidelné dary farnosti*: VS 1111, "Přijato v roce 2026 (k 30. 6.)" **95 760 Kč**, "Zkopírovat VS".
   - *Fond PULS*: description, an expandable table "Příspěvky farnosti podle let" (Rok / Předpis / Od dárců / Ze sbírky — **check the column names** against the current page), link "Přispět přes Donator.cz ↗".
   - *Pastorační aktivity děkanství Tišnov*: description, link "O projektu na Donator.cz ↗".
5. Link "Starší projekty a jejich vyúčtování →" (`/financni_podpora/starsi`, not designed yet; can reuse the project card without the payment box, with a "Dokončeno" state).

### 22.2 Data (per project)
| Field | Notes |
|---|---|
| title, place, description | plain text |
| variable symbol | e.g. 5555; also used to generate the QR Platba (SPAYD: `SPD*1.0*ACC:<IBAN>*X-VS:5555*MSG:Dar – <project>`) |
| budget, grants, gifts, work done | integers in Kč; "work done" optional |
| as-of date | "Stav k …" shown once above the cards |
| active / finished | finished projects move to Starší projekty |

Copy buttons use the Clipboard API and announce "Zkopírováno" (`aria-live`). Every copy button (here and on Kontakty, 15.1) sits **on its own line under the value** and has a **fixed minimum width** that fits its longer label (about 168 px for "Zkopírovat" / "Zkopírováno", 230 px for "Zkopírovat číslo účtu", 160 px for "Zkopírovat VS"), with the label centred, so switching the label never changes the button width or re-wraps the layout.

## 23. Odkazy (`/odkazy`)

Mockups: `mockups/Odkazy-*`. Section colour: blue (group Farnost). Reached from the "Více" menu and footer.

- Breadcrumb, H1 "Odkazy", lead "Užitečné stránky církve, katolických médií a obcí naší farnosti." and a small note with an external-link icon: "Odkazy vedou na jiné weby a otevírají se v novém okně."
- Links are regrouped into **four groups**, each an H2 with a shard in the group colour:
  - **Církev** (blue): Česká biskupská konference, Biskupství brněnské, Vatican News (česky), Papežská misijní díla.
  - **Média** (magenta): Katolický týdeník, Radio Proglas, Signály, Katolik.cz.
  - **Modlitba a Bible** (green): Breviář (ebreviar.cz), Bible on-line (biblenet.cz), Katechismus.
  - **Obce farnosti** (orange): Kuřim, Moravské Knínice, Jinačovice, Česká.
- **Link card** (`--surface`, radius 18, padding 16, the whole card is the link): a 44 px tile in the group tint with the initial letter in the group ink (replace with the site's favicon if you like), the name (17 px bold), a one-line description, and the domain with an external-link icon in the group ink. Grid: 1 column mobile, 2 tablet, 4 desktop.
- `target="_blank" rel="noopener"` and visually hidden "(otevře se v novém okně)", as on the current site. Use **https** URLs.
- Data: a simple list (group, name, description, URL) editable in the admin.

## 24. Výuka náboženství (`/vyuka_nabozenstvi`)

Mockups: `mockups/Nabozenstvi-*`. Section colour: **green** (group Život ve farnosti).
- Breadcrumb, H1, lead "Náboženství pro děti z 1. až 9. třídy …".
- **"Rozvrh výuky"** with "Školní rok 2026/2027" on the right, and a **school switcher**: pills `ZŠ Tyršova · ZŠ Jungmannova · Moravské Knínice · Fara Kuřim` (`role="tablist"`, active = green fill with dark text). Mobile: one scrolling row.
  - Tablet/desktop: a table (Třída as a green pill, **Den**, **Hodina**, Místo, Vyučující), with a visually hidden `<caption>`.
  - Mobile: each row becomes a card: a 76 px green tile "třída 1.–2.", then "**pátek · 12:15–13:00**", the room and the teacher.
  - Without JS show all four tables one under another (each with an H3 school name); the switcher is an enhancement.
- Three cards (desktop 3 columns, tablet 2, mobile stacked):
  - **Přihláška** (green tint, corner triangle): text + green button "Přihláška do náboženství" (the current JPG; ideally a PDF or an online form) and an outline button "Zásady výuky (PDF)".
  - **Kontakt**: avatar initials, *Hanka Prokopová – pastorační asistentka*, buttons Zavolat / Napsat e-mail (real phone and e-mail from the admin; the mockup uses placeholders).
  - **Omlouvání**: short text on excusing absence, pointing to the PDF.
- Data: school → rows (class, day, time, room, teacher), school year label. Editable each September.

## 25. Seznam aktivit (`/aktivity`)

Mockups: `mockups/Aktivity-*`. Section colour: green.
- H1 "Seznam aktivit", lead "Co se ve farnosti děje a na koho se obrátit. MK = Moravské Knínice."
- **Search** "Hledat aktivitu nebo jméno" (matches name, contact names and frequency) and **filter pills** with counts: `Vše 60 · Pravidelné 24 · Správa a komunikace 8 · Jednorázové 28` (`aria-pressed`). Count line with Czech plurals: "Zobrazena jedna aktivita / Zobrazeny 2 aktivity / Zobrazeno 5 aktivit" ("Nalezen…" while searching).
- One section per group (H2 with a shard: Pravidelné green, Správa blue, Jednorázové magenta), cards in a grid (1 / 2 / 3 columns), `--surface`, radius 18:
  - name (17 px bold); a clock row with the frequency if known ("každou neděli po mši v 10:30"); a person row with contact names;
  - **"hledáme"** (no one responsible yet) is shown in magenta ink – an invitation to help;
  - if the activity has its own page (group template, section 27, or Výuka náboženství), a link "Více o skupině →".
- Bottom panel "Chcete se zapojit?" (green tint) with a button to Kontakty.
- Contacts: show **names only**; phone/e-mail only for people who agreed (GDPR). Data: group, name, frequency, contacts, optional page link.

## 26. Kronika farnosti (`/kronika_prehled_udalosti`)

Mockups: `mockups/Kronika-*`. Section colour: blue.
- H1 "Kronika farnosti", lead; **era pills** `Vše · 13.–18. století · 19.–20. století · Novější opravy`.
- Each era: H2 + a **vertical timeline** (`<ol>`): a right-aligned year column (92 / 130 / 150 px), a 2 px line with dots, and the text.
  - **Milestones** (1226 first church, 1286 own parish, 1766–1772 rebuilt, 1893 organ, 2000 new façade): bigger blue-ink year, 16 px blue dot, text in a blue-tint bubble. Others: 10 px grey dot, plain text.
  - Entries are sorted by year (the current page has a few out of order: 1833, 1843).
- The mockup texts are **shortened paraphrases** – take the exact wording from the current chronicle.
- Footer note linking to the 800-year article and Kněží – rodáci.

## 27. Group page template (example: Schola, `/aktivity/schola`)

Mockups: `mockups/Schola-*`. One template for **Schola, Chrámový sbor, Společenství mládeže, Katecheze pro děti (pravidelné)** and future groups (Ministranti, Farní kavárna …). Colour: green.
Every block is optional; a group fills only what it has.
1. Breadcrumb `Úvod › Seznam aktivit › Schola` (groups live under Seznam aktivit).
2. **Hero photo** (220 / 320 / 380 px, radius, green corner triangle), H1 and a one-sentence tagline.
3. **"O nás"** text and the **info box** "Kdy · Kde · Kontakt" (green tint, icon rows with uppercase green labels; contact name + role, and the phone as text when it is known; the buttons Zavolat / E-mail show only for a phone or an e-mail we have, so a contact with neither has no buttons). Desktop: text left (1.6 fr), info box right (1 fr); smaller screens: text, then the box.
4. **Fotografie**: a square-thumbnail grid (6 on mobile in 3 columns, 4 on tablet, 6 on desktop) + "Zobrazit všech 18 fotografií →"; thumbnails open the **lightbox** (section 21) and zoom to 103 % on hover (motion rules in section 5). Source: a Zonerama album or uploaded photos.
5. **Video** ("Poslechněte si nás"): YouTube cards (16:9 thumbnail, play button, duration, title; the thumbnail zooms to 103 % on hover, section 5) + link to the channel. Use `youtube-nocookie.com` and load the player only after a click (privacy + speed).
6. **Další skupiny**: 3 cards linking to other groups + "Všechny aktivity farnosti →".
7. Optional **Ke stažení** block, before Další skupiny, with its own title: link cards (surface, radius 18, bold label, external-link icon in green ink; 1 / 3 / 3 columns), e.g. Schola "Noty a zpěvníky"; or voice cards marked "Jen pro vnitřní potřebu sboru" (Chrámový sbor, 27.1).
Data per group: name, slug, tagline, hero photo, text, when (one or more lines), where, contact (name, role, phone, e-mail), photos, videos, downloads.

### 27.1 The other group pages

All use the same template; the blocks each one uses:

| Page | Route | Blocks | Notes |
|---|---|---|---|
| **Schola** | `/aktivity/schola` | hero, O nás + info box, Fotografie, Video, **Noty a zpěvníky**, Další skupiny | the reference example; "Noty a zpěvníky": 3 link cards (songbooks, Regenschori, the schola's own repertoire) |
| **Chrámový sbor** | `/aktivity/chramovy_sbor` | hero, O nás + info box (two contacts: sbormistr Adam Janík, varhaník Jan Čáp), **Noty a nahrávky pro členy**, Další skupiny | the downloads block: 4 voice cards (Soprán, Alt, Tenor, Bas – "noty (PDF) a nahrávky (MP3)") linking to the choir's shared folder, with a magenta lock pill "Jen pro vnitřní potřebu sboru"; access is given by the choirmaster (the folder itself is protected, the page only links to it) |
| **Společenství mládeže** | `/aktivity/spolecenstvi_mladych` | hero (the group's **poster** can be the hero image), O nás + info box, **Příští setkání**, Další skupiny | "Příští setkání": a blue-tint card with a date tile (NE / 11), "Neděle 11. 10. v 18:30", place and topic, and "Všechna setkání v kalendáři →"; filled automatically from the next event of the youth calendar category; hidden when there is none |
| **Katecheze pro děti** | `/aktivity/katecheze_pro_deti` | hero, **Pro rodiče** text + info box, **Jak to probíhá**, Fotografie (9), link card to **Mimořádné katecheze**, Další skupiny | "Jak to probíhá": 4 numbered step cards (Začátek mše → Po evangeliu → Katecheze → Obětování), 1 / 2 / 4 columns; the orange link card leads to the seasonal stories (advent, půst …) |

- The texts in these mockups are **drafts** written from the old pages (some of them now only say "Stránku připravujeme"): times, places and contacts must be confirmed by each group. Phones and e-mails in the mockups are placeholders ("[telefon]").
- "Další skupiny" always lists the other three group pages; Seznam aktivit links each of these activities to its page ("Více o skupině →").

## 28. Finanční podpora – starší projekty (`/financni_podpora/starsi`)

Mockups: `mockups/PodporaStarsi-*`. Colour: orange.
- Breadcrumb `Úvod › Finanční podpora › Starší projekty`, H1, lead with thanks.
- One card per project (`--surface`): place chip, green **"Dokončeno · 2019–2025"** pill, H2, one-line summary, and two totals on the right: **Náklady celkem** and **Dotace celkem** (sum of the yearly rows).
- **"Vyúčtování podle let (7)"** as `<details>` (the first project open by default; opens by height, 200 ms, section 5):
  - tablet/desktop: a table Rok / Provedené práce / Rozpočet / Dotace / Dary / **Náklady**, numbers right-aligned, no wrapping;
  - mobile: one card per year (year + costs on top, the works, then a 3-column mini `<dl>` Rozpočet / Dotace / Dary).
- "—" when a value is not recorded. Two rows for one year are allowed (fara 2020: two stages).
- Link back "← Aktuální projekty a jak přispět".

## 29. Tábor (`/farni_tabor/…`)

Mockups: `mockups/TaborInfo-*`, `mockups/TaborVedouci-*`, `mockups/TaborKontakt-*`,
`mockups/TaborRocniky-*`. Colour: magenta (the footer group's colour), with the
other brand tints for cards. The menu group is called **"Tábor"** (it was "Farní tábor").
The old year pages (`/farni_tabor/2019` … `/2026`) are **not** rebuilt; the current
year's page is designed in 29.7.

### 29.1 Shared header

Each of the four main pages keeps its old route and starts with the same header:
- breadcrumb `Úvod › Tábor › <page>` ("Tábor" links to O táboru);
- eyebrow **"Farní tábor"** (13 px, uppercase, magenta-ink) above the H1 with the magenta shard; the H1 is the page name (O táboru, Vedoucí, Kontakt, Ročníky); a one-line lead;
- **sub-navigation** `<nav aria-label="Stránky tábora">`: four 44 px pills O táboru · Vedoucí · Kontakt · Ročníky. Current page: magenta fill, white text, `aria-current="page"`; others `--surface` with a `--line` border. Mobile: one horizontal scrolling row bleeding to the screen edges; tablet/desktop: wrapping row.

### 29.2 O táboru (`/farni_tabor/informace`)

1. **Hero photo** (220 / 320 / 400 px, radius 24–28) with a green shard top-left and an orange shard bottom-right.
2. **"Tábor 2027 – připravujeme"** panel (magenta tint, magenta corner shard, tent icon tile): two white boxes **Termín** ("upřesníme" until known) and **Přihlášky** ("zveřejníme zde a v aktualitách"), buttons "Zeptat se vedoucích" (→ Kontakt) and "Minulé ročníky". When the 2027 page exists, the panel shows the real dates and its main button becomes "Více o táboru 2027 →". Desktop: the panel sits beside "Jak to začalo" (grid 1.5fr / 1fr); mobile/tablet: it comes **before** the text, right under the hero.
3. **Jak to začalo**: the camp has run since 2019, started by the společenství mladých (linked to its page, 27.1).
4. **Pro koho je tábor**: three tinted cards with a corner shard: *Děti do 15 let* (účastníci, blue), *Mládež 15–18 let* (praktikanti, green), *Dospělí* (vedoucí, orange); 1 / 3 / 3 columns. Under them a surface note about the **setkání všech účastníků** before the summer.
5. **Co na táboře děláme**: icon rows (Hry, Rozvojové programy, Duchovní program, Táboráky, Výlet do okolí); 1 / 2 / 3 columns.
6. **Co pro nás tábor znamená**: quote cards (`<figure>` + `<blockquote>` + `<figcaption>` with an initial avatar and the first name). The texts are the participants' own words from the current page (Jakub, Terka, Štěpánka, Ondra, Dori); the mockup shows three with placeholders.

### 29.3 Vedoucí (`/farni_tabor/vedouci`)

- Lead: "Tým tábora 2026: …" (the year changes with the team).
- Three groups, each an H2 with a count ("Vedoucí 6"):
  1. **Hlavní vedoucí a zdravotnice** (magenta): larger cards on the magenta tint, role badge in solid magenta;
  2. **Vedoucí** (blue);
  3. **Praktikanti** (green), with the line "Praktikanti jsou mladí od 15 do 18 let, kteří se učí vést tábor."
- Card: photo, **first name**, age muted ("22 let", optional), role badge (Hlavní vedoucí, Zdravotnice, Vedoucí, Praktikant / Praktikantka), and a 1–2 sentence bio.
- **Photo size:**
  - **Mobile / tablet:** a round avatar (64 px for the first group on tablet, 52 px otherwise) beside the text; 1 / 2 columns.
  - **Desktop:** a large portrait photo, **4:5**, radius 16. First group: horizontal cards (photo 200×250 left, text right), 2 columns. Vedoucí and Praktikanti: vertical cards (photo on top, text below), **4 columns**.
- **Lightbox:** a photo is a link (`aria-label="Zobrazit fotku: Honza"`) with a round magnifier badge (24 px on the avatar, 36 px on the desktop photo). It opens the photo lightbox (section 21) at that person, as a portrait (4:5) image: counter "1 / 15" and the name at the top; caption "Honza · Hlavní vedoucí · 22 let" (mobile: the role between the arrows); prev/next and swipe go through **everyone who has a photo**, in page order; thumbnails on desktop; closing returns to Vedoucí. There is no Zonerama button. Mockups: `mockups/Lightbox-Tym-*`.
- **Without a photo** (Olda and Dominik in the mockup): the first-name initial on the group tint, in the same shape and size, not clickable and not in the lightbox.
- Many team members are **minors**: show only first names, keep ages and photos optional, and publish a photo only with consent (parents' consent for under-18s).
- Ends with a magenta-tint link card "Máte dotaz k táboru?" → Kontakt.
- Data per person: first name, age (optional), role, bio, photo (optional), order. Group by role.

### 29.4 Kontakt (`/farni_tabor/kontakt`)

- Lead: "S jakýmkoli dotazem nebo žádostí k táboru se prosím obracejte pouze na tyto kontaktní osoby."
- Two cards (1 / 2 / 2 columns), each in its own tint with a corner shard: initials avatar, H2 name, uppercase role (**Tomáš Planer** – komunikace s rodiči, blue; **Jan Cejnek** – hlavní vedoucí, green).
  - Telefon as a 20 px bold `tel:` link; E-mail as a `mailto:` link with the subject "Farní tábor" (wraps anywhere on mobile).
  - "Zkopírovat e-mail" outline button on its own line (fixed min-width 190 px; label changes to "Zkopírováno", same rule as 15.1).
  - Buttons **Zavolat** (filled) and **Napsat e-mail** (outline), each at least 140–160 px and wrapping.
- Under the cards: a surface note **"Během tábora"** (when the leaders can be reached; text to confirm) and a link card "Jiné záležitosti farnosti" → `/kontakty`.

### 29.5 Ročníky (`/farni_tabor/rocniky`)

- A grid of year cards, newest first (1 / 2 / 4 columns), from 2019.
- Card (`--surface`, radius 18–22): a photo area (190 / 170 / 190 px) in the year's tint with a **big year label** on a white chip bottom-left; H2 = the theme of the camp game (e.g. "Piráti z Ostrova"; the year is in the heading for screen readers: "Tábor 2019: Piráti z Ostrova"); the dates; the place with a pin; and **"Fotky z tábora"** linking to that year's Zonerama album (new window, external icon, hidden "(otevře se v novém okně)").
- There are **no detail pages** for past years. Old URLs `/farni_tabor/2019` … `/2026` should redirect (301) to Ročníky (optionally with `#rok-2019` anchors on the cards).
- Known data: 2019 *Piráti z Ostrova*, 15.–21. 8. 2019, fara v Ostrově u Macochy, album 5571364; 2020: 15.–22. 8. 2020, Staré Hutě, album 6515817. The other years (themes, dates, places, album links) must be filled in; the mockup marks them with `[…]`.
- Data per year: year, theme, start/end date, place, cover photo, album URL.

### 29.6 Dark theme

The usual mapping (section 10). White boxes and chips on tints (Termín/Přihlášky, avatars, the year chip) map to `--raised`.

### 29.7 Tábor 2027 (`/farni_tabor/2027`)

The one place with everything parents need for this year's camp. News posts, the homepage, the calendar and the menu **link here** instead of repeating the details, so a change (free places, a moved meeting) is made once. Mockups: `mockups/TaborRok-*` and the states board `mockups/TaborPrihlasky.dc.html`. All bracketed values are placeholders.

1. **Header** as in 29.1: breadcrumb `Úvod › Tábor › Tábor 2027`, H1 "Tábor 2027", lead (dates · place). **The theme of the camp game is a secret until the camp**, so the page never names it; only the past years' cards (29.5) do. The sub-navigation gets a fifth pill **"Tábor 2027" in first place** – on this page and on the other four Tábor pages, from the day this page is published.
2. **Hero + registration panel**. Desktop: grid 1.4fr / 1fr (photo or camp poster left, panel right, same height); tablet/mobile: hero (320 / 220 px), then the panel.
   - **Panel** (magenta tint, magenta corner shard): status pill, H2, one or two lines, and depending on the state the free-places meter and the button.
   - **Registration = external form (Google Forms).** The button "Přihlásit dítě ↗" (magenta fill, white text, 52 px) opens the form in a **new window**, with `aria-label` "Přihlásit dítě – online formulář (otevře se v novém okně)". Under it: "Formulář běží na Google Forms. Po odeslání vám přijde potvrzení e-mailem." The form link is stored in the admin, never hard-coded.
   - **Free places**: "Volná místa 12 z 40" + a 10 px bar (`role="meter"`). The admin updates the count by hand (Google Forms gives us no live count); if it is not filled in, the meter is hidden. The page is first published without it; it is filled in when places stay free, or set to 0 once the camp is full.
   - **Five states** (states board): 1 *Před spuštěním* – grey pill "Přihlášky od [date]", no button; 2 *Otevřeno* – green pill, meter, button; 3 *Poslední místa* (fewer than ~5 free) – orange pill and orange bar; 4 *Obsazeno* – blue pill, outline button "Přihlásit náhradníka ↗" (a waiting-list form or the same form with a note); 5 *Po uzávěrce* – grey pill, text pointing to the info below. The state follows the dates and the count set in the admin.
   - **Terms of participation**: the last line of the panel, in all five states: "Součástí přihlášky jsou **podmínky účasti**: storno, mobilní telefony a souhlasy rodičů." (14 px, `--ink-2`), linking to 29.8.
3. **Základní informace**: tinted tiles (`<dl>`), 2 / 3 / 6 columns – Termín, Místo (+ "Ukázat na mapě"), Pro koho, Cena (+ what it includes), Kapacita, Doprava.
4. **Jak se přihlásit**: four numbered steps (blue, green, orange, magenta circles), 1 / 2 / 4 columns – fill in the form → wait for the confirmation e-mail with the variable symbol → pay by the due date → bring the documents.
5. **Platba** (blue tint) and **Dokumenty ke stažení** (surface): side by side on desktop, stacked otherwise.
   - Platba: rows Číslo účtu, Částka, Variabilní symbol ("z potvrzovacího e-mailu"), Zpráva, Splatnost; 44 px copy buttons (tooltip "Kopírovat") for the account and the message; a QR payment code (generated without the VS, or omitted); note to pay only after the confirmation.
   - Dokumenty: rows with a file icon, name, "PDF · what to do with it", and a 44 px download button (tooltip "Stáhnout PDF"): the medical certificate and the declaration of no infection. The camp rules (táborový řád) are not here; they are handled at the camp. Under the rows a note about the insurance card copy and medicines.
6. **Důležité termíny**: three tinted cards – setkání všech účastníků, Odjezd, Návrat (date + time + place); 1 / 3 / 3 columns; link "Termíny najdete i v kalendáři farnosti →". The camp and the meeting are also entered as events (Aktuality), which puts them in the parish Google Calendar (16).
7. **Co s sebou**: a line about phones and valuables (it follows the terms, 29.8), then five checklist groups – Do kufru: vybavení, Do kufru: oblečení, Do kufru: osobní hygiena, Nepovinná výbava, S sebou na sraz; 1 / 3 / 3 columns. The items are the parish's own list, which stays the same every year. "Seznam k vytištění (PDF)" is an optional link under the groups, shown only when there is a file.
8. **Časté dotazy**: `<details>` rows (52 px summary, chevron). Answers come from the leaders.
9. **Máte otázku?** (magenta tint): "Zeptat se vedoucích" (→ Kontakt) and "Tým tábora 2026" (→ Vedoucí; the year is that of the team the page shows, 29.3). Full-width buttons on mobile.

**Elsewhere while the page exists**
- **Seasonal menu item** (4.1a): "Tábor" links to `/farni_tabor/2027`; it may switch on from the day the page is published (not only from 1. 3.).
- **O táboru** (29.2): the "Tábor 2027" panel shows the real dates and the registration state; its main button becomes "Více o táboru 2027 →".
- **Footer / "Více" menu** (20): "Tábor 2027" is the first link in the Tábor group.
- **Homepage**: no camp card or block of its own. The camp is an ordinary event in Aktuality (4.4), shown when it is among the nearest ones.
- **Aktuality**: the camp is an event whose detail links here, like the nativity exhibition's event links to Betlémy (30); short posts (registration open, last places, photos online) link here too.
- **After the camp**: the page is retired – its URL redirects to Ročníky (29.5), where 2027 gets its card with the photo album, like the older years.

### 29.8 Podmínky účasti (`/farni_tabor/podminky`)

What the parents agree to by sending the registration. No mockup: a plain text page built from existing parts. The Google form and the registration panel (29.7) link here; it is not in the sub-navigation, the menu or the footer.

- Header as in 29.1 (breadcrumb `Úvod › Tábor › Podmínky účasti`, no current pill), then "Platné od **1. 1. 2027**".
- Four sections with an H2 and the magenta shard, text up to 680 px wide: storno podmínky (`#storno`), mobilní telefony (`#mobilni-telefony`), informace o zdravotním stavu (`#zdravotni-stav`), poučení o osobních údajích (`#osobni-udaje`). The ids are link targets, so they do not change.
- The wording is the parish's document. When it changes, change the "Platné od" date too.

## 30. Betlémy (`/betlemy`)

Mockups: `mockups/Betlemy-*` (during the exhibition), `mockups/BetlemyPred-*`,
`mockups/BetlemyPo-*`. Colour: **orange** (the seasonal menu slot keeps
Petrklíč's colour), with a five-point **star** as the season's motif. One page replaces the old
"Rozcestník" and "Výstava" (`/betlemy/rozcestnik`, `/betlemy/vystava`; redirect both
to `/betlemy`). The yearly contest pages and older photo albums stay on the old site
and are only linked.

The mockup texts are **2025 content with the dates moved to 2026/27** (7th year; opening
19. 12. 2026 – 3. 1. 2027; mass for the intentions 10. 1. 2027). Everything must be
confirmed for the real season; `[upřesníme]` marks what was not on the old pages.

### 30.1 Page states

The page is one template whose order and content follow the date (Europe/Prague) and
the opening days entered in the admin:

| State | When | Order of blocks |
|---|---|---|
| **Před zahájením** | from 1. 11. to the first opening day | header, "Na této stránce", status, Společný betlém, Otevírací doba, Kde, Putování, Co uvidíte, Videa, Soutěž, Modlitba, Z minulých ročníků, Proč betlémy |
| **Během výstavy** | first – last opening day | header, "Na této stránce", status, Otevírací doba, Kde, Co uvidíte, Videa, Soutěž, Společný betlém, Putování, Modlitba, Z minulých ročníků, Proč betlémy |
| **Po skončení** | from the day after the last opening day (also out of season, reached from the footer) | header, "Na této stránce", status, Výsledky soutěže, Děkujeme vystavovatelům, Fotografie, Videa, Modlitba (only the mass date), Proč betlémy |

### 30.2 Blocks

- **Header:** breadcrumb `Úvod › Betlémy`; eyebrow with a star "Advent a Vánoce 2026 · 7. ročník" (orange-ink); H1 "Betlémy v Kuřimi" with the orange shard; one-sentence lead.
- **"Na této stránce"** (instead of a sub-navigation; the page has no subpages): anchor pills (40 px, surface with `--line` border) to the blocks of the current state; mobile: one horizontal scrolling row. Sections have `scroll-margin-top` so the sticky header doesn't cover their heading.
- **Status panel** (orange tint, orange and blue corner shards, photo on the right on tablet/desktop and below on mobile):
  - before: white pill "Výstava začne za 21 dní", H2 "Zahájení v sobotu 19. prosince ve 14:00", the places and the last day; buttons **"Přinést figurku do betlému"** (orange fill, dark text) and "Otevírací doba";
  - during, on an opening day: green pill "Právě otevřeno" (`role="status"`) while open, H2 "Dnes otevřeno 14:00–17:00", and "Příště …"; on other days "Příště otevřeno v pátek 1. ledna 14:00–17:00". Buttons **"Plánek výstavy (PDF)"** and "Kde co najdete";
  - after: "Výstava 2026 skončila", H2 "Děkujeme za návštěvu!", buttons "Výsledky soutěže" and "Fotografie z výstavy".
- **Otevírací doba:** a list box (radius 18), one row per opening day: weekday + date, hours (bold, `#8A4B00`), and an optional note (zahájení, vánoční příběh se scholou, poslední den). Today: green tint row with a "dnes" pill; past days at 55 % opacity. Under it the 24. 12. note.
  - **Pro školy a školky** (optional, under the note): the times reserved for school and nursery classes, kept apart from the public hours. Blue-tint card with a 48 px blue corner shard, H3, "Tyto časy jsou vyhrazené pro předem domluvené návštěvy tříd ze škol a mateřských škol." and a table on a white radius-16 box (Den · Školy · Školky; times bold in blue ink, "—" where none is reserved). Today and past days look as in the list above. These are not opening days, so they never change the page's state (30.1).
- **Kde výstavu najdete:** two cards with a corner shard: **Kostel sv. Maří Magdaleny** (blue tint: pod kůrem, venku u věže, dvě oratoře v 1. patře s vlastními vchody) and **Fara** (green tint: sál v přízemí, vstup bočním vchodem dřevěnou brankou, white pill "Bezbariérový vstup"). Buttons "Orientační plánek (PDF)" and "Navigovat".
- **Co uvidíte:**
  - **Novinka roku** – a featured panel (orange tint, corner shard): 4:3 photo of the nativity, pill "Novinka roku · největší betlém výstavy", H3 (e.g. "Malovaný betlém br. Milana Dolečka"), short text, where to find it (`[upřesníme]` in the mockup), and a white "O autorovi" box with a short bio (on mobile a collapsed `<details>` "O autorovi"). Desktop: photo left, text right; tablet/mobile stacked.
  - **Betlemáři, kteří nám zapůjčili betlémy** – H3, one lead line with the total ("…přivezli **kolem 150 betlémů**"), then a card grid (1 / 2 / 3 columns). Desktop/tablet card: 4:3 photo, tag pill (technique, e.g. "mechanické betlémy"), name (H4), place, a 2–3 line teaser in the third person, and a `<details>` "Celý medailonek" (chevron) with the exhibitor's own words (lightly edited). Mobile card: compact – 88 px thumbnail beside name, place and tag; the teaser (bold) and the full text are both inside "Celý medailonek", so the list stays short. A card without a full text has no expander. No per-exhibitor counts.
  - Then three small surface cards: Betlémy dětí z MŠ a ZŠ (with the total, "**Kolem 30 betlémů** vyrobily děti…"), Rodinné betlémy (lent by people from Kuřim and around), Venkovní betlém ZŠ DiviZna.
- **Děkujeme vystavovatelům** (after state only, after Výsledky soutěže): H2, one line of thanks and name pills (name + place as written on the card, e.g. "Bohumil Dušek z Prahy") – the novelty author first, then the exhibitors. The "Poděkování" chip in "Na této stránce" links here.
- **Betlémy ve videu** (all states; after Co uvidíte, in the after state after Fotografie; chip "Videa" in "Na této stránce"): H2, the TV report, cards of Instagram reels and a privacy note. Without a report and reels the block and its chip are hidden.
  - **TV report** (optional, above the reels): one 16:9 YouTube card like those of the group pages (27, item 5) – dark play circle, length bottom right, played in place from `youtube-nocookie.com` only after a click – with the title (H3, "Reportáž Kuřimského magazínu") and "Otevřít na YouTube ↗" under it. Width: full on mobile, 2/3 on tablet, 584 px on desktop.
  - **Click-to-load:** nothing from Instagram loads on the page. Each card shows our own poster (9:16, radius 18, an orange play circle, a white "Reel · Instagram" pill) and is a link-button labelled "Přehrát video: {title} (otevře přehrávač Instagramu)".
  - **Tap → video lightbox** (the section 21 lightbox, mockup `mockups/Lightbox-Video-*`): top bar "Video n / 3" + title and Zavřít; in the middle Instagram's own embed (`instagram.com/reel/{id}/embed`, loaded only now; width about 340–400 px, it brings its own header and footer); Předchozí / Další video (sides on tablet/desktop, bottom bar on mobile, swipe on mobile, ← → and Esc on the keyboard); a white "Otevřít na Instagramu ↗" pill. One video → no prev/next (as in 21).
  - Under each card: the title (H3) and "Otevřít na Instagramu ↗" (new window) as a fallback.
  - Layout: desktop three 280 px columns (left-aligned), tablet 3 columns, mobile a horizontal swipe row of 168 px cards with scroll snap.
  - Note under the list (info icon, muted): "Videa se načtou z YouTube nebo Instagramu až po klepnutí na přehrát. Tyto služby pak mohou ukládat cookies."
  - The account must be public. Store the clean reel URL without tracking parameters (`https://www.instagram.com/reel/DgN60e5uij-/`).
- **Soutěž o nej betlém** (blue): before/during a blue-tint card (H3 "Hlasujte pro nejhezčí betlém": how many nativities, made by the 3rd classes of which schools, visitors vote at the exhibition by the nativity's number, results after the end), then H3 **"Soutěžní betlémy"** – one card per candidate: 4:3 photo with the number as a blue pill ("č. 1", top left – the same number as on the ballot), class (bold) and school. Desktop and tablet 5 columns, mobile a horizontal swipe row of 168 px cards. After: **results** – a one-line summary (number of nativities, schools, ballots, invalid ballots) and a podium of 3 cards (place in a coloured circle, class, school, photo of the nativity, "Betlém č. n", votes); 1 / 3 / 3 columns. In the mockup the order and votes are placeholders ("?"). Until the results are known: "Výsledky soutěže zveřejníme brzy.". A season whose contest is not known yet has neither the block nor its chip.
- **Společný kuřimský betlém** (green tint): what to bring, three white facts (Výška: nejvýše 20 cm · Kdy: 6.–24. 12. · Kam: do kostela v Kuřimi) and a "Dotazy" box with the phone as a `tel:` link. Shown first in the "before" state, because that's when people need it.
- **Betlémské putování Kuřimí** (magenta): text with the number of nativities, two cards (Pro děti: collecting letters from the stars; Pro dospělé), the date and start of the route (`[upřesníme]` in the mockup) and the poster with the route (opens in the poster lightbox, section 21). A season whose walk is not known (or has none) has neither the block nor its chip.
- **Místo pro modlitbu:** surface card with a 16:9 photo of the place (candles in sand, the box for intentions; left on desktop/tablet, on top on mobile) and next to it the text – candles under the choir, the box for thanks and intentions, the mass date for these intentions ("upřesníme" until it is known) – and the quote from the place as an orange-bordered line: „Zapálená svíce je symbolem dobra, které přejeme sobě i druhým.“ After the exhibition: only the mass date (candle icon, no photo).
- **Z minulých ročníků / Fotografie:** during and before, year pills 2025 … 2020 linking to the Zonerama albums (new window), and a line linking the contest results 2025 and 2024 on the old site. After: a thumbnail grid of this year's album (opens the photo lightbox) + "Celé album výstavy 2026 na Zonerama", then the year pills.
- **Proč stavíme betlémy:** a blue-tint fact card (St Francis of Assisi, Greccio 1223; "letos je to 803 let" is computed).

### 30.3 Data

| Field | Notes |
|---|---|
| season / year, ročník | "Advent a Vánoce 2026 · 7. ročník" |
| opening days[] | date, from–to, note; drive the states (30.1), the status panel and the seasonal menu item (4.1a) |
| school visits[] | optional: date, time for schools, time for nurseries (either may be missing) |
| places[] | name, address, notes (list), accessibility flag, map query; plan PDF |
| totals | approx. number of nativities from exhibitors ("kolem 150") and from schools and nurseries ("kolem 30") |
| report | optional: YouTube video of the TV report (id, title, length, thumbnail) |
| videos[] | title, Instagram reel URL (clean, public account), poster image (our own still), optional length |
| novelty | title, text, where, photo, author (name, place, bio) |
| exhibitors[] | name, place, tag (technique), teaser (3rd person), full text (own words, optional), photo; order as entered. Exhibitors without a text yet are left out. Photos of people only with consent. |
| contest | optional; text; candidates[] (number, class, school, photo); after the exhibition: ballots, invalid, results[] (place, candidate number, votes) |
| shared nativity | text, max height, from–to, where, phone |
| walk (putování) | optional; text, number of nativities, date and start, poster image |
| prayer | text, quote, photo, mass date and time |
| albums[] | year, Zonerama URL; this year's album for the "after" state |

### 30.4 Dark theme

The usual mapping (section 10). The orange buttons keep dark text (`#111923`); white chips and boxes on tints map to `--raised`.


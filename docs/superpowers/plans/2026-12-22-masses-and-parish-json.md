# The regular schedule and the parish data as JSON: implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or
> superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** The regular mass schedule and the parish's site-wide data live in `masses.json` and `parish.json`, and a
content change (a mail or a local `parish-change-content` run) may change them.

**Architecture:** The values move from `src/content/masses.ts` and `src/content/site.ts` to two JSON files, each
checked by a zod schema on load and exported by a loader in `src/content/loaders/` under the names used today. What
is code (the places, the routes, the navigation, the calendars, the environment settings) stays where it is. Both
files then join `CHANGE_FILES`, with one frozen rule for the carousel.

**Tech stack:** TypeScript, zod 4 (`z.strictObject`), Vitest, Next.js 16 static export. No new dependency.

**Spec:** `docs/superpowers/specs/2026-12-22-masses-and-parish-json-design.md`. Read it first; this plan argues from
it. The pattern it follows is `docs/superpowers/specs/2026-12-20-hand-edited-content-json-design.md`.

## Global constraints

- The site renders exactly what it renders today (Task 1's output comparison proves it after Tasks 2 and 3).
- `places`, `otherChapels` and `parishChurches` stay in `src/content/masses.ts`; `links`, `mainNav`, `seasonalNav`,
  `navGroups`, `parishCalendars`, `SITE_URL`, `SITE_HOST`, the environment settings and `siteOpenGraph` stay in
  `src/content/site.ts`.
- No exported name or type changes; an importer changes only the path it imports from.
- A loader does not import `masses.ts` or `site.ts` for values; `site.ts` may import the parish loader
  (`siteOpenGraph` needs `parish.name`). No import cycle.
- No schema a loader of this plan uses may import `@/lib/shared/html` (client components reach both loaders).
- Imports: same folder `./x`, anything else `@/…`, never `../` under `src/` (`.claude/rules/structure.md`). A loader
  imports its data as `@/content/<name>.json`.
- `src/lib` never imports content data (`.claude/rules/structure.md`); `@/content/site` and `@/content/types/*` only.
- English for code, comments, docs and commit messages; Czech only in the content values, copied character for
  character from the TypeScript files.
- Never edit `design/DESIGN.md`. Never change `scripts/deploy.sh`.
- One commit per task from Task 2 on, made with the `commit` skill. Never `--no-verify`.
- Tasks 2 and 3 end with the full check of `docs/conventions.md`; Task 4 too (it touches `scripts/`, the skill and a
  test that reads `src/content/`).
- Nothing is released by this plan: no `pnpm release`, no tag, no push.

## Review focus

Conditions the spec implies that are likely to bite, each pinned by the test or check named:

1. A mail writes a time as `8.00`, a place the parish has no church in, or leaves a `not-first-in-month` service
   without its `first-in-month` variant: `put` refuses, naming the path (Task 2, schema tests).
2. A mail renames a village in `parish.json`, and `parishChurches` (code) still has the old name: `put` runs
   `src/content/masses.test.ts` and puts the file back (Task 4, the file's `tests`).
3. A mail adds a carousel slide or changes a slide's `file`: refused by the frozen rule; a changed `alt` passes
   (Task 4, `frozen.test.ts`).
4. A mail sets `contacts.venue` to an id `venues.json` does not have, or office hours that end before they start:
   refused (Task 3, the loader test and the schema test).
5. A PR that changes only `masses.json` shows no "Bohoslužby" section unless both workflows' condition names the
   file (Task 4, Step 5; a workflow has no unit test, so the reviewer reads both conditions).
6. The HTML parser reaching the browser's JavaScript through a new schema import (Task 5, Step 3).

---

### Task 1: The output comparison (no commit)

**Files:**

- Create, outside the repository: `$CMP/compare-out.mjs` (`$CMP` is a scratch folder you choose)

**Interfaces:**

- Produces: `node $CMP/compare-out.mjs <before-dir> <after-dir>` prints one line per file that differs
  (`differs: kontakty/index.html`), one per file only one side has (`only before: …`, `only after: …`), and exits 1
  when it printed any. It compares every `.html`, `.ics`, `.xml`, `.txt` and `.json` file outside `_next/`; in HTML
  it first removes the `<script>…</script>` and `<link …>` elements and every `/_next/static/…` address (they carry
  build hashes). `$CMP/before/`: the `out/` of the commit before Task 2. `$CMP/noise.txt`: the lines the script
  prints for two builds of that same commit.

- [ ] **Step 1:** Write `compare-out.mjs` (Node built-ins only).
- [ ] **Step 2:** `pnpm build && cp -r out $CMP/before && pnpm build && node $CMP/compare-out.mjs $CMP/before out > $CMP/noise.txt`.
      Expected: `noise.txt` is empty or lists only pages that hold a build time; read each and note why.

---

### Task 2: `masses.json`

**Files:**

- Create: `src/content/masses.json`, `src/content/loaders/masses.ts`
- Modify: `src/lib/services/schema.ts`, `src/lib/services/schema.test.ts`, `src/content/masses.ts`,
  `src/content/masses.test.ts`, `src/content/types/services.ts` (the comment naming where the schedule lives)
- Modify (import path only): `src/app/porad_bohosluzeb/page.tsx`, `src/components/home/NextMass.tsx`,
  `src/server/calendar.ts`, `src/lib/services/service-sheet.test.ts`, `scripts/lib/services/add-exception.ts`,
  `scripts/lib/calendar/services-sync.ts`, and any other file `grep -rn "regularServices\|sacraments\|intentions"`
  shows importing them from `@/content/masses` or `./masses`

**Interfaces:**

- Produces: `massesFileSchema` (`src/lib/services/schema.ts`), a `z.strictObject` of
  `{ regularServices: RegularService[], sacraments: { confession, baptism }, intentions: Intentions }`.
- Produces: `src/content/loaders/masses.ts` exporting `regularServices: RegularService[]`,
  `sacraments: { confession: string; baptism: string }`, `intentions: Intentions`, parsed with
  `parseOrThrow(massesFileSchema, data, "src/content/masses.json")`.

- [ ] **Step 1: Write the failing schema tests** in `src/lib/services/schema.test.ts`, a `describe("massesFileSchema")`
      built on one valid file (two Friday Kuřim services, `first-in-month` and `not-first-in-month`, plus texts):
  - accepts the valid file, and the valid file with `title`, `note` and `closed: { from: "07-01", to: "08-31" }`;
  - refuses an unknown key at the top and in a service (`z.strictObject`);
  - refuses `weekday: 7`, `time: "8.00"`, `place: "vranov"`, `rule: "sometimes"`, `closed.from: "7-1"`, each with
    the issue's path (`["regularServices", 0, "time"]`);
  - refuses a `not-first-in-month` service with no `first-in-month` service of the same weekday and place, at that
    service's path, with the message `has no first-in-month variant`;
  - refuses an empty or whitespace-only `sacraments.confession`, and an empty `intentions.reasons`.
- [ ] **Step 2:** `pnpm exec vitest run src/lib/services/schema.test.ts`. Expected: FAIL, `massesFileSchema` is not exported.
- [ ] **Step 3: Implement `massesFileSchema`.** Reuse `clockSchema`, `z.enum(PLACE_IDS)`, and the month-day and
      trimmed-text rules the file or `@/lib/shared/schema` already has (move one to `shared/schema.ts` when a second
      group needs it). The variant rule is a `superRefine` on the file.
- [ ] **Step 4:** Run the schema tests. Expected: PASS.
- [ ] **Step 5: Create `src/content/masses.json`** with the three values of `masses.ts`, key for key and in the same
      order; `closed: summerBreak` is written out as `{ "from": "07-01", "to": "08-31" }` in the two services that
      have it.
- [ ] **Step 6: Create the loader**, with a header comment in the form of `src/content/loaders/venues.ts`, taking
      over the comments of the three exports.
- [ ] **Step 7: Trim `masses.ts`** to `places`, `otherChapels`, `chapel` and `parishChurches`, and change every
      importer of the three moved names to `@/content/loaders/masses`.
- [ ] **Step 8: Move the tests.** From `src/content/masses.test.ts`, drop "has a valid regular schedule" and "only
      lets a not-first-in-month service give way…" (the schema holds both now) and add:

  ```ts
  it("has no regular service in a place with services by agreement", () => {
    expect(regularServices.filter((s) => places[s.place].byAgreement)).toEqual([]);
  });
  ```

- [ ] **Step 9:** The full check (`pnpm format && pnpm test && pnpm lint && pnpm exec tsc --noEmit && pnpm build`),
      then `node $CMP/compare-out.mjs $CMP/before out`. Expected: green, and no line outside `noise.txt`.
- [ ] **Step 10: Commit** `refactor(content): move the regular schedule to masses.json`.

---

### Task 3: `parish.json`

**Files:**

- Create: `src/content/parish.json`, `src/content/loaders/parish.ts`, `src/content/loaders/parish.test.ts`,
  `src/lib/contacts/schema.ts`, `src/lib/contacts/schema.test.ts`
- Modify: `src/content/site.ts`, `src/content/site.test.ts`, `src/content/masses.test.ts` (import path),
  `src/content/loaders/web-links.ts`, `src/lib/shared/structured-data.ts` and its test, its three callers
  (`src/app/page.tsx`, `src/app/kontakty/page.tsx`, `src/components/news/EventDetail.tsx`),
  `scripts/lib/change-content/frozen.ts` (import path), the comment headers of `src/content/types/contacts.ts` and
  `src/content/types/home.ts`
- Modify (import path only): every file `grep -rnE "\b(contacts|parish|priest|socialLinks|webmaster|carouselSlides)\b.* from \"(@/content|\.)/site\""`
  lists (about 25, under `src/app`, `src/components`, `src/content/loaders`, `scripts/lib`). A file that also imports
  a name that stays gets two import lines.

**Interfaces:**

- Produces: `parishFileSchema` (`src/lib/contacts/schema.ts`), a `z.strictObject` with the keys `parish`, `contacts`,
  `priest`, `socialLinks`, `webmaster`, `carouselSlides`, each a `z.strictObject` (or an array of them) with the
  fields `site.ts` has today.
- Produces: `src/content/loaders/parish.ts` exporting `parish`, `contacts`, `priest`, `socialLinks`, `webmaster`,
  `carouselSlides: CarouselSlide[]`. The types of the first five are the schema's (`z.infer`), exported from the
  schema file as `Parish`, `Contacts`, `Priest`, `SocialLink`, `Webmaster`; `contacts.officeHours` is
  `OfficeHours[]`.
- Produces: `parishJsonLd(url: string, today: IsoDate, data: { parish: Parish; contacts: Contacts })` and
  `eventJsonLd(event: NewsEvent, url: string, organizer: string, venue?: Venue)`. `structured-data.ts` no longer
  imports the two values (`src/lib` takes no content data); the callers pass them from the loader.

- [ ] **Step 1: Write the failing schema tests** in `src/lib/contacts/schema.test.ts`, on one valid file:
  - accepts the valid file; refuses an unknown key at the top and in `contacts`;
  - refuses a village or social link `href` of `http://…` and of a site path; refuses a `mapEmbed` that is not an
    `https://mapy.com/` address;
  - refuses `contacts.email` and `webmaster.email` that are not e-mail addresses, an empty `phone`, an `ico` that is
    not 8 digits, a `bankAccount` that is not `<digits>/<4 digits>` (a prefix `<digits>-` allowed);
  - refuses office hours with `from: "9"`, with `to` not after `from` (message `must end after it starts`), with
    `weekday: 7`, with `closed.to: "8-31"`;
  - refuses a carousel slide with an empty `alt`, with a `file` that is not `<name>.webp` (no `/`), and the same
    `file` twice (`refuseRepeats`); refuses an empty `carouselSlides` and an empty `villages`;
  - refuses `contacts.venue` that is not kebab-case (`kebabIdSchema`).
- [ ] **Step 2:** Run them. Expected: FAIL, the module does not exist.
- [ ] **Step 3: Implement `parishFileSchema`** with the rules the tests name. No import of `@/lib/shared/html`.
- [ ] **Step 4:** Run them. Expected: PASS.
- [ ] **Step 5: Write the failing loader test** `src/content/loaders/parish.test.ts`:

  ```ts
  it("names the parish office by a venue of the list", () => {
    expect(Object.hasOwn(venues, contacts.venue), contacts.venue).toBe(true);
  });
  it("has the file of every carousel slide", () => {
    const missing = carouselSlides.filter((s) => !existsSync(join("public/assets/img/pozadi", s.file)));
    expect(missing).toEqual([]);
  });
  ```

- [ ] **Step 6: Create `src/content/parish.json`** with the six values of `site.ts`, key for key; `officeHours` goes
      inside `contacts`, its break written out. **Create the loader** (the header comment in the venue loader's
      form, the exports' comments taken over from `site.ts`).
- [ ] **Step 7: Trim `site.ts`**: remove the six values and `officeHours`, import `parish` from the loader for
      `siteOpenGraph`, and drop the type imports it no longer needs. Change `web-links.ts`, `frozen.ts` and every
      other importer to the loader.
- [ ] **Step 8: Change `structured-data.ts`** to the two signatures above, with its test and its three callers.
- [ ] **Step 9: Move the tests.** Drop "Úřední hodiny (site.ts)" from `site.test.ts` (the schema holds it); the
      "Menu" test stays. `masses.test.ts` imports `parish` from the loader.
- [ ] **Step 10:** The full check, then the output comparison. Expected: green, no line outside `noise.txt`;
      `pnpm --silent uploads linked` prints the same list as on the commit before the task.
- [ ] **Step 11: Commit** `refactor(content): move the parish data to parish.json`.

---

### Task 4: Both files in the content changes

**Files:**

- Modify: `scripts/lib/change-content/files.ts`, `scripts/lib/change-content/frozen.ts`,
  `scripts/lib/change-content/frozen.test.ts`, `scripts/lib/change-content/files.test.ts` (the `../site.ts` case of
  its `it.each` stays: a `.ts` path is still refused)
- Modify: `.github/workflows/content-change.yml` (line 235), `.github/workflows/content-fix-run.yml` (line 354)
- Modify: `.claude/skills/parish-change-content/SKILL.md`, and `unattended.md` beside it where it lists what is
  refused
- Modify: `README.md` (the `src/content/` line of the layout and the paragraph "Changes to the other texts…"),
  `docs/content-pipelines.md` ("Content changes by e-mail"), `.claude/rules/content-and-time.md` (the "Schedule" and
  "Office hours" bullets) and `.claude/rules/structure.md` where they name `masses.ts` or `site.ts` for a moved
  value, the header comment of `scripts/lib/change-content/frozen.ts`

**Interfaces:**

- Consumes: `massesFileSchema` (Task 2), `parishFileSchema` (Task 3).
- Produces: two entries of `CHANGE_FILES`:

  ```ts
  "masses.json": {
    name: "the regular schedule",
    schema: massesFileSchema,
    tests: [...CONTENT_TESTS.masses, ...CONTENT_TESTS.serviceSheets],
  },
  "parish.json": {
    name: "the parish's contacts",
    schema: parishFileSchema,
    tests: [...loaderTest("parish"), ...CONTENT_TESTS.masses, ...loaderTest("web-links")],
  },
  ```

- Produces: `frozenProblem("parish.json", before, after)` returns
  `"it changes the carousel beyond the photos' descriptions"` when the slides' `file` values differ in any way (one
  added, removed, renamed or moved), and `undefined` otherwise.

- [ ] **Step 1: Write the failing tests** in `frozen.test.ts`: for `parish.json`, a changed `alt` and a changed
      `contacts.phone` return `undefined`; a slide added, a slide removed, two slides swapped and a `file` renamed
      each return the message above; `masses.json` with any change returns `undefined`.
- [ ] **Step 2:** `pnpm exec vitest run scripts/lib/change-content`. Expected: the new `frozen` tests FAIL; "covers
      every JSON content file" already fails since Task 2 if run alone, and passes after Step 3.
- [ ] **Step 3: Add the two `CHANGE_FILES` entries and the frozen rule.**
- [ ] **Step 4: Update the skill** so `files.test.ts` ("names every file in scope in its table") passes:
  - two rows in "The files in scope": `masses.json`, "the regular mass schedule, and the texts on confession,
    baptism and mass intentions", shown on `/porad_bohosluzeb/`, the next-mass countdown and the "Bohoslužby"
    calendar; `parish.json`, "the parish's contacts: the address, phone, e-mail and office hours, the priest, the
    villages, the bank account, the social links, the webmaster, and the carousel photos' descriptions", shown on
    `/kontakty/`, the footer and the homepage;
  - the sentence after the table keeps `service-sheets.json`, `src/content/news/` and "any `.ts` file (the routes
    and the menu in `site.ts`, the places in `masses.ts`, the loaders, the types, the tests)";
  - a row in "What `put` refuses" for the carousel message: "change only an `alt`; a new photo is the maintainer's";
  - in "What is refused, and what to do instead", the row on the regular schedule and the contacts becomes: "the
    menu, a page's address, a church or its colour, a new carousel photo" with "the maintainer changes the code";
  - in "What a change may hold", "People as the records name them" gains: the priest and the webmaster are
    published with the contact `parish.json` holds, and no other person's contact joins it;
  - Step 1 gains a sentence: a change of one day's services is a schedule exception; `masses.json` changes only
    when the request says the schedule changes for good ("od září každý čtvrtek v 18:30"), and a request that does
    not say which is asked about (an unattended run: a blocking question).
- [ ] **Step 5: Change both workflow conditions** to `git diff --quiet … -- src/content/schedule-exceptions.json
src/content/masses.json` (same command, one more path), and the comment above each if it names the file.
- [ ] **Step 6: Update the docs and rules** listed under Files: each names the two JSON files where it names the
      content a change may touch, and "the TypeScript data" in the refused lists becomes "the routes, the menu and
      the places".
- [ ] **Step 7:** `pnpm format && pnpm test && pnpm lint && pnpm exec tsc --noEmit && pnpm build`. Expected: green
      (`skill-quotes.test.ts` checks the quoted outputs of the skill).
- [ ] **Step 8: Try the command on both files**, in a scratch folder outside the checkout:
  - `pnpm change-content get masses.json $S`, change one `time`, `put … --check`. Expected:
    `Changed: regularServices[0].time`; then set the time to `8.00`. Expected: `change-content: masses.json is not
valid` and the path.
  - `pnpm change-content get parish.json $S`, change one `alt`. Expected: `Changed: carouselSlides[0].alt`; then
    change that slide's `file`. Expected: `change-content: parish.json is refused: it changes the carousel beyond
the photos' descriptions`.
  - Run no `put` without `--check`; `git status` stays clean of content.
- [ ] **Step 9: Commit** `feat(scripts): let a content change update the regular schedule and the parish's contacts`.

---

### Task 5: The whole check (no commit unless it finds something)

- [ ] **Step 1:** The full check once more on the last commit, then
      `node $CMP/compare-out.mjs $CMP/before out`. Expected: no line outside `noise.txt`.
- [ ] **Step 2: The browser check** of `.claude/rules/design-check.md` (`pnpm mockups` next to `pnpm preview`): the
      homepage (carousel, next mass, footer), `/porad_bohosluzeb/` and `/kontakty/` at 390, 834 and 1440 px, light
      and dark. Expected: as the mockups and as before; the next-mass countdown and the office's open/closed status
      still update in the browser.
- [ ] **Step 3: The parser stays out of the browser.** Find the HTML parser's package name in
      `src/lib/shared/html.ts`, then search `$CMP/before/_next/static` and `out/_next/static` for a string unique to
      it. Expected: the same result in both (absent, or in the same chunks as before).
- [ ] **Step 4:** Report to the maintainer: the commits, the check results, and that nothing was pushed or released.

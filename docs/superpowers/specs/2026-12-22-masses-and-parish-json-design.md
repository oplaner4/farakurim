# The regular schedule and the parish data as JSON, in the content changes

## Intent

A mail to the content change pipeline (and a local `parish-change-content` run) can change the regular mass schedule
and the parish's site-wide data: the contacts, the office hours, the priest, the bank account. They are what the
parish would most often ask to change, and today they are TypeScript (`masses.ts`, `site.ts`), which `put` and the PR
patch guard refuse.

**Why now:** the pipeline's spec (`2026-12-20-content-changes-email-pipeline-design.md`, "Open questions") left them
out because a wrong edit shows on every page. That caution is dropped: every change arrives as a pull request the
maintainer can refuse, and the senders are trusted.

## Goals

- The values a mail may change live in two JSON files, each with a zod schema and a loader, as the other content
  files do (`2026-12-20-hand-edited-content-json-design.md`).
- Both files are in `CHANGE_FILES`, so `pnpm change-content get`/`put`, the patch guard, the report and the summary
  handle them like the other files.
- The site renders exactly what it renders today.
- A file that breaks its rules fails `pnpm test` and `pnpm build` with a message naming the field.

## Non-goals

- No new guard for the regular schedule: the maintainer reviews the PR. The "Bohoslužby" section a change PR gets
  for `schedule-exceptions.json` (the calendar events that need a person, `pnpm calendar-sync … --problems`) is
  shown for `masses.json` too: the two workflows' condition gains the file.
- No change to the routes, the navigation (`links`, `mainNav`, `seasonalNav`, `navGroups`), the calendars
  (`parishCalendars`), the environment settings or `siteOpenGraph`: they stay code in `site.ts`.
- `places`, `otherChapels` and `parishChurches` stay code in `masses.ts`: they are tied to the `PlaceId` type, the
  section colours and the venues, and a test pins the locations the Bohoslužby calendar matches its events by.
- No new carousel photo by mail: a slide needs a file, and a content change adds none.
- No edits to `design/DESIGN.md`.

## Anti-goals

- A mail that can change a route, a menu item or a calendar id.
- A schema that pulls the HTML check (`html.ts`) into the browser's JavaScript: client components reach both loaders.

## Approaches

1. **Two JSON files beside the code that stays (chosen).** `masses.json` and `parish.json`, with loaders; `masses.ts`
   and `site.ts` keep what is code. It is the way the other pages went, so the commands, the guards and the skill
   need only two new entries and their rules.
2. **Let the pipeline edit the TypeScript files.** No conversion, but `put` checks a copy against a schema and names
   the changed JSON paths, and the patch guard accepts whole files: neither works on TypeScript, and a mail could
   then change a route or an environment setting.
3. **One JSON file per export** (`contacts.json`, `priest.json`, …). The narrowest scope per file, but six small
   files for values one page (Kontakty) and the footer show together.

Chosen: 1, by the maintainer, on 2026-12-22.

## The files

### `src/content/masses.json`

- `regularServices`: the list as it is (`weekday`, `time`, `place`, and the optional `title`, `rule`, `note`,
  `closed`). The summer break is written out in each service that has it (`{ "from": "07-01", "to": "08-31" }`).
- `sacraments` (`confession`, `baptism`) and `intentions` (`intro`, `why`, `reasons`, `note`): plain text.

The schema (`src/lib/services/`) checks what `masses.test.ts` checks today as data rules: the weekday 0–6, a clock
time, a place that is a key of `places`, month-day breaks, and that a `not-first-in-month` service has a
`first-in-month` variant of the same weekday and place.

The loader `src/content/loaders/masses.ts` exports `regularServices`, `sacraments` and `intentions`. `masses.ts`
keeps `places`, `parishChurches` and their tests. The schema takes the place ids from `PLACE_IDS`
(`src/content/types/services.ts`), so the loader and `masses.ts` do not import each other.

### `src/content/parish.json`

- `parish` (`name`, `villages`, `bankAccount`, `ico`), `contacts` (`street`, `postalCode`, `town`, `venue`,
  `mapEmbed`, `phone`, `email`, `officeHours`, `officeHoursOther`), `priest`, `socialLinks`, `webmaster` and
  `carouselSlides`.

The schema (`src/lib/contacts/` or where the plan finds the neighbours) checks: `https://` addresses for the
villages, the social links and `mapEmbed` (a `mapy.com` address); `venue` as a venue id; e-mail addresses; the
office hours as `site.test.ts` checks them today (clock times, `to` after `from`, month-day breaks); a carousel
slide's `file` as a file name and a non-empty `alt`.

The loader `src/content/loaders/parish.ts` exports the six names. `site.ts` imports `parish` from it for
`siteOpenGraph`; the loader does not import `site.ts`.

### Importers

Each importer changes only the path it imports from (`@/content/site` or `@/content/masses` to the loader), about 25
files. No name or type changes.

## The pipeline

- `CHANGE_FILES` gets both files, with their names and content tests.
- `content-change.yml` and `content-fix-run.yml` run the Bohoslužby calendar preview when `masses.json` changed, as
  they do for `schedule-exceptions.json`.
- `put` refuses a change of `parish.json` that adds, removes, reorders or renames a carousel slide's `file`: only
  `alt` may change, as the gallery guard allows only an album's `title`.
- The test that lists every `src/content/*.json` as in scope or left out names both.
- `parish-change-content`: the two files join "The files in scope" (with what each holds and where it shows), the
  line "nor any `.ts` file (`site.ts`, `masses.ts`, …)" and the refusal row for the regular schedule and the contacts
  go, and the carousel refusal joins "What `put` refuses". The "People as the records name them" rule gains the
  priest and the webmaster as people the site already publishes a contact of.
- `README.md` and `docs/content-pipelines.md` name the two files where they list the content files.
- The pipeline's spec keeps its text; this document is the later version it names.

## Left to the builder

- Where each schema file goes and what it is named, by the neighbouring schemas.
- Whether the two test files stay beside `masses.ts`/`site.ts` or split between them and the loaders.
- The exact wording of the refusal and of the skill's rows.

## Checked

The full check and the browser check of `docs/conventions.md` (Kontakty, Pořad bohoslužeb, the homepage and the
footer, at 390, 834 and 1440 px, light and dark), and `pnpm change-content get`/`put --check` on both files.

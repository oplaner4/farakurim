# Hand-edited content as JSON data: design

Status: implemented (2026-12-20). The hand-edited pages of `src/content/` become JSON files checked by a schema on load, as events,
service sheets, albums, Petrklíč issues, venues and schedule exceptions already are. No plan yet. Date: 2026-12-20.

## Intent

Twelve content files are TypeScript source today, and two loaders (`petrklic.ts`, `gallery.ts`) hold hand-edited
values next to their code. Some of the twelve are pure data; six mix their texts with code that builds the addresses
of uploaded files (`photo()`, `Array.from({ length: 19 }, …)`), and nothing checks their shape beyond the types.

**Why:** the pipeline that lets other people ask for text changes by e-mail
(`2026-12-20-content-changes-email-pipeline-design.md`, waiting for this) may only change files that hold no code.
With every changeable value in JSON, its guard is a path rule and a schema, and the job that pushes can load the
changed file safely. It also finishes what the October conversions started: one way to store content.

## Goals

- Every value a person of the parish could ask to change lives in a `src/content/*.json` file.
- The site renders exactly what it renders today.
- A file that breaks its rules fails `pnpm test` and `pnpm build` with a message naming the field.
- The importers of the content change only the path they import from: every loader lives in
  `src/content/loaders/` and exports the names and types its module exports today.
- `src/content/` shows what it holds at a glance: the data at the top, the code that reads it in one subfolder.

## Non-goals

- `site.ts` and `masses.ts` stay TypeScript: the routes, the navigation, the settings read from the environment, and
  the regular mass schedule, which is built from the venues.
- No change to what the pages show, to the content types' meaning, or to the uploaded files and their paths.
- No new commands or skills for these files (the e-mail pipeline's spec adds what it needs).
- `bible-quote.ts` stays: one fallback verse from the mockups, not parish text.

## The folder

```
src/content/
  *.json       the content, one file per domain
  news/        the events, one JSON file per month
  loaders/     one <name>.ts per JSON file (and news.ts for the events), each with its <name>.test.ts
  types/       the content types
  site.ts, masses.ts, bible-quote.ts     the three that stay TypeScript, with their tests
```

The loaders move, not the JSON files: the content commands, the pipelines' guards, the skills, the docs and open
content PRs name the JSON paths, while a loader's path is named only by the imports. The three TypeScript files stay
at the top level: they are hand-written content, not loaders, and three files do not need a folder of their own.

## What is converted

One JSON file per content file, of the same name, with its loader in `loaders/`:

| Commit | Domain     | What                                                                                                                                              |
| ------ | ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1      | the move   | The loaders that exist move to `loaders/` with their tests: `gallery`, `petrklic`, `schedule-exceptions`, `venues`, and `news/index.ts` as `news` |
| 2      | parish     | `parish-council`, `native-priests`, `synod`                                                                                                       |
| 3      | activities | `activities`, `groups`, `religious-education`                                                                                                     |
| 4      | camp       | `camp`                                                                                                                                            |
| 5      | nativity   | `nativity`                                                                                                                                        |
| 6      | support    | `support`, `support-archive`                                                                                                                      |
| 7      | others     | `web-links`, `chronicle`                                                                                                                          |
| 8      | loaders    | `petrklicTexts` and `petrklicEditorial` into `petrklic.json`; `GALLERY_URL` into `gallery.json`                                                   |

Commit 1 changes no content: only the files' places, the imports (`@/content/venues` becomes
`@/content/loaders/venues`), and what names the old places (`CONTENT_READERS` and the walk of the content modules
in `scripts/lib/upload-links/linked.ts`, `README.md`, `.claude/rules/structure.md`, the skills and docs that name a
loader). In commits 2 to 7 each `.ts` file becomes a JSON file and a loader in `loaders/`, its test moves beside the
loader, and its importers get the new path in the same commit.

One domain per commit, each with the full check and the output comparison below. The order of the domains is by how
likely a request is (the council and the groups first); any order works, as they do not depend on each other.

## Decisions

### The JSON file and its loader

- `src/content/<name>.json` holds an object with one key per value the module exports today
  (`{ "council": …, "meetings": […] }`), written as its schema outputs it and formatted by Prettier.
- `src/content/loaders/<name>.ts` imports it statically (`@/content/<name>.json`), checks it with `parseOrThrow` and the schema, and exports the same
  names and types as today. It holds no hand-edited value. Not `server-only`: client components and the scripts
  import these modules.
- The comments of today's files that explain where a value comes from move to the loader or the schema. A note the
  editor of the data needs (the rule for a replaced plan's file name in `nativity.ts`) becomes a schema rule where it
  can be checked, and a comment in the loader otherwise.

### Schemas

- `src/lib/<group>/schema.ts` per domain, as `lib/gallery/schema.ts` and `lib/venues/schema.ts`: `z.strictObject`
  everywhere, so an unknown or misspelt field fails; texts trimmed and non-empty; dates `z.iso.date()`; the shared
  pieces from `lib/shared/schema.ts`.
- The content types in `src/content/types/` stay the source of the shapes; each schema is typed against its type
  (`z.ZodType<T>`), so the two cannot drift apart.
- The rules the content tests check today stay in the tests when they need other content (a venue that exists, a
  linked upload that is staged), and move into the schema when one record decides them.

### Uploaded files

- A link to an uploaded file is stored in full, root-relative (`/uploads/tabor/o-taboru.webp`), as the news records
  store theirs, checked by `uploadSchema`.
- A list the code generates today is stored as what generates it, and the loader builds the addresses: a group's
  photos as a count (`"photos": 19`), a camp leader's photo as the slug, a camp year's cover as the year. The helpers
  (`photo()`, `cover()`) move to `src/lib/<group>/` with tests. **Why:** nineteen pairs of addresses
  that differ in one number are noise to read and to review, and the folder convention stays in one place.
  A camp year's Zonerama album is not an uploaded file: it is stored as its full address, and `zonerama()` goes.
- `linkedUploads()` (`scripts/lib/upload-links/linked.ts`) walks the loaders' exported values as it does today, so
  the release's check of linked uploads sees the same links.

### Values from `site.ts`

- A route is stored as its key in `links` (`"href": "schola"`), and the loader resolves it; the schema accepts only
  the keys of `links`. A renamed route still changes in one place.
- The office address in `groups.ts` (`contacts.street`) becomes a marker the loader fills (the field is either a
  text or `{ "address": "office" }`, with an optional text before it for "zkoušky na faře, …").
- `web-links.ts` takes the villages' links from `parish.villages`: that group is stored as `{ "from": "villages" }`
  and resolved by the loader.

### HTML texts

- The council's meeting reports and the native priests' biographies stay HTML strings.
- The conversion adds no rule about which tags they hold: the maintainer is their only author until the e-mail
  pipeline exists, and that pipeline's spec adds the check ("HTML texts" there), as its reason is text that arrives
  by mail.
- The priests' biographies build two upload links with `${UPLOADS}`; in JSON they are written out in full.

### Petrklíč and gallery

- `petrklic.json` gains `texts` and `editorial` beside `issues`; `gallery.json` gains `profileUrl` beside `albums`.
  The schemas require them.
- `pnpm stage-content petrklic`, `pnpm add-album` and the other writers of these two files read the whole file and
  write it back with the new keys kept; their tests cover it.

## How it is checked

- Each commit: the full check of `docs/conventions.md`.
- **Same output, in place of the browser check** (the maintainer's decision for this work, as no component and no
  style changes): `pnpm build` before and after each commit, and the two `out/` folders compared. When the HTML of
  every page is the same apart from the build's own hashes, nothing a visitor sees changed, at any width or theme.
  A page whose HTML differs gets the browser check of `docs/conventions.md` (three widths, both themes), or the
  difference is removed.
- `pnpm uploads linked` prints the same list before and after.

## Decided, and left for later

- `nativity.json` is one file now. It will need splitting (it gains a season a year); not in this work.
- The exact form of the `site.ts` markers is settled per file in the plan (the keys above are the proposal).

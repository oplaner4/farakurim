# Hand-edited content as JSON data: implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or
> superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Every value of `src/content/` a person of the parish could ask to change lives in a JSON file checked by a
schema on load, with the loaders in `src/content/loaders/`, and the site renders what it renders today.

**Architecture:** Each hand-edited `src/content/<name>.ts` becomes `src/content/<name>.json` (data only) and
`src/content/loaders/<name>.ts` (reads it, checks it with a zod schema from `src/lib/<group>/schema.ts`, exports the
names and types the old module exported). Values the old files computed (photo addresses, routes of `site.ts`) are
stored as what generates them and resolved by the loader.

**Tech stack:** TypeScript, zod 4 (`z.strictObject`), Vitest, Next.js 16 static export. No new dependency.

**Spec:** `docs/superpowers/specs/2026-12-20-hand-edited-content-json-design.md`. Read it first; this plan argues
from it.

## Global constraints

- `site.ts`, `masses.ts` and `bible-quote.ts` stay TypeScript at the top of `src/content/`, with their tests.
- The JSON files stay at `src/content/<name>.json`; only loaders and their tests live in `src/content/loaders/`.
- No change to what a page shows, to a content type's meaning, or to an uploaded file's path.
- No HTML tag rule in this work (the e-mail pipeline's spec adds it).
- Imports: same folder `./x`, anything else `@/…`, never `../` (`.claude/rules/structure.md`). A loader imports its
  data as `@/content/<name>.json`.
- `src/lib` may import `@/content/site` and `@/content/types/*`, never content data.
- English for code, comments, docs and commit messages; Czech only in the content values.
- Never edit `design/DESIGN.md`.
- One commit per task from Task 2 on, made with the `commit` skill, type and scope `refactor(content)`. Never
  `--no-verify`.
- Each task ends with the full check of `docs/conventions.md` and the output comparison of Task 1, which stands in
  for the browser check (the maintainer's decision for this work).
- Nothing is released by this plan: no `pnpm release`, no tag.

## Review focus

Conditions the spec implies that are likely to bite, each pinned by a test in the task named:

1. A hand-edited JSON file with a misspelt or unknown key: the build and the tests fail naming the file and the
   field, never a silently missing value (every schema test, "refuses an unknown key").
2. A photo count raised above the files that exist: the release's check of linked uploads must still see every
   generated address (Task 4 and 6: the loader test compares the built addresses; `pnpm uploads linked` unchanged).
3. A route key that `links` does not have (`"href": "schol"`): refused with the allowed keys named (Task 4).
4. `pnpm add-album` or `pnpm stage-content petrklic` writing its file back without the new keys, which would then
   fail to load (Task 9: a writer test per command).
5. An empty or whitespace-only text where the page needs one: refused (every schema test, on one required text).

Not covered here, for the e-mail pipeline's plan: the `sheet` kind of `scripts/lib/content-pr/patch.ts` allows every
`src/content/*.json`, so after this work a service sheet PR's patch could touch the new files too.

---

## The conversion pattern

Tasks 3 to 8 apply these steps to each file they name. "Old module" is `src/content/<name>.ts` as it is before the
task.

**P1. Schema test first.** In `src/lib/<group>/schema.test.ts`: the real `src/content/<name>.json` parses; a copy
with one unknown key is refused (`problemPaths()` from `@/test/content-checks` names it); a copy with one required
text set to `"  "` is refused; plus the cases the task lists. Run it: it fails because the schema does not exist.

**P2. Schema.** In `src/lib/<group>/schema.ts`, `export const <name>FileSchema`: `z.strictObject` at every level,
texts `z.string().trim().min(1)`, dates `z.iso.date()`, clock times `clockSchema`, uploads `uploadSchema`, ids
`kebabIdSchema` where the id is kebab-case today. Where the stored form equals the content type, type the schema
against it (`z.ZodType<T>`); where it differs, export the stored type as `z.infer` and name it `Stored<T>`. A rule
the old content test checked that one file decides (order, unique ids) becomes a `superRefine` of the file schema,
and its test case moves to the schema test.

**P3. JSON file.** Write `src/content/<name>.json` with the keys the task gives. Fill it from the old module's
exported values, not by retyping: a throwaway `tsx` script that imports the old module and prints the values, then
the stored forms of this plan applied by hand to the computed fields. Format with Prettier.

**P4. Loader with an equality test.** Create `src/content/loaders/<name>.ts`: imports `@/content/<name>.json`,
`parseOrThrow(<name>FileSchema, data, "src/content/<name>.json")`, exports the old module's names with their types.
While the old module still exists, add to `src/content/loaders/<name>.test.ts`:

```ts
import * as old from "@/content/<name>";
import * as loaded from "./<name>";

it("loads what the TypeScript module held", () => {
  expect({ ...loaded }).toEqual({ ...old });
});
```

Run it until it passes. This is the exact proof for the data, including what the HTML comparison cannot see (values
only client components read after a click).

**P5. Switch over.** Delete the old module and the equality test. Move `src/content/<name>.test.ts` to
`src/content/loaders/<name>.test.ts` (merging with the file of P4) and point its imports at the loader. Change every
importer from `@/content/<name>` (or `./<name>` inside `src/content/`) to `@/content/loaders/<name>`. The comments of
the old module that explain where the values come from go to the loader's header.

**P6. What names the file.** Update each place that names `content/<name>.ts`: `.claude/rules/content-and-time.md`,
`.claude/rules/structure.md`, `README.md`, the skills in `.claude/skills/`, `docs/`. Find them with
`grep -rn "<name>\.ts" .claude README.md docs --include=*.md` (leave `docs/superpowers/` as history). A new
`src/lib` file that uses `UPLOADS_PATH` gets its line in `LINK_BUILDERS` of `scripts/lib/upload-links/linked.ts`
(`scripts/lib/upload-links/linked.test.ts` fails without it).

**P7. Check and commit.** `pnpm format && pnpm test && pnpm lint && pnpm exec tsc --noEmit && pnpm build`, all
green; the output comparison of Task 1 with no page outside the noise list; `pnpm --silent uploads linked` printing
the same list as before the task; then the commit.

---

### Task 1: The output comparison (no commit)

**Files:**

- Create, outside the repository: `$CMP/compare-out.mjs` (`$CMP` is a scratch folder you choose; nothing of this task
  is committed)

**Interfaces:**

- Produces: `node $CMP/compare-out.mjs <before-dir> <after-dir>` prints one line per page whose normalized HTML
  differs (`differs: aktivity/schola/index.html`), one per page only one side has (`only before: …`, `only after:
…`), and exits 1 when it printed any. `$CMP/noise.txt`: the pages that differ between two builds of the same
  commit.

- [ ] **Step 1: Write `compare-out.mjs`.** It walks both folders for `*.html`, and compares each pair after this
      normalization (Node's standard library only, as the script lives outside the repository):

```js
const normalize = (html) =>
  html
    // Scripts carry chunk names and the build's timestamp; JSON-LD is content and stays.
    .replace(/<script(?![^>]*application\/ld\+json)[^>]*>[\s\S]*?<\/script>/g, "")
    .replace(/<link[^>]*rel="preload"[^>]*>/g, "")
    .replace(/\/_next\/static\/[^"'\s)]+/g, "/_next/static/X");
```

- [ ] **Step 2: Measure the noise.** On a clean `main`: `pnpm build && cp -r out $CMP/a`, again
      `pnpm build && cp -r out $CMP/b`, then `node $CMP/compare-out.mjs $CMP/a $CMP/b > $CMP/noise.txt`. The pages
      listed differ by the build's time alone (the next mass, the calendars). Expected: a short list, none of it under
      `pastoracni_rada/`, `knezi_rodaci/`, `synoda/`, `aktivity/`, `vyuka_nabozenstvi/`, `farni_tabor/`,
      `financni_podpora/`, `odkazy/`, `kronika_prehled_udalosti/`, `petrklic/` or `fotogalerie/`. If a page of those
      is in it, stop and report: the comparison cannot prove that page, and it needs the browser check instead.

- [ ] **Step 3: The procedure every later task uses.** Before the task's first edit: `pnpm build && rm -rf
$CMP/before && cp -r out $CMP/before` and `pnpm --silent uploads linked > $CMP/linked-before.txt`. After its
      last edit: `pnpm build`, `node $CMP/compare-out.mjs $CMP/before out`, and `pnpm --silent uploads linked | diff
$CMP/linked-before.txt -`. Pass: every line the comparison prints is in `noise.txt`, and the diff is empty. A
      page outside the noise list gets the difference removed, or the browser check of `docs/conventions.md` with
      the maintainer told.

### Task 2: Move the loaders that exist

**Files:**

- Move: `src/content/{gallery,petrklic,schedule-exceptions,venues}.ts` and their `.test.ts` →
  `src/content/loaders/`
- Move: `src/content/news/index.ts` → `src/content/loaders/news.ts`; `src/content/news/news.test.ts` →
  `src/content/loaders/news.test.ts`
- Modify: every importer (about 70 files: `news` 33, `venues` 20, `gallery` 8, `petrklic` 6, `schedule-exceptions`
  2; `src/content/masses.ts` imports `./venues`)
- Modify: `scripts/lib/upload-links/linked.ts` (`CONTENT_READERS` key `"news/index.ts"` → `"loaders/news.ts"`)
- Modify: `README.md` (Project layout), `.claude/rules/structure.md`, `.claude/rules/content-and-time.md`, and the
  skills and docs that name one of the five paths

**Interfaces:**

- Produces: `@/content/loaders/gallery`, `…/petrklic`, `…/schedule-exceptions`, `…/venues`, `…/news`, each with the
  exports its module has today. Later tasks add loaders beside them.

- [ ] **Step 1:** Take the "before" build and list (Task 1, Step 3).
- [ ] **Step 2:** `git mv` the ten files. In each moved loader, the JSON import becomes `@/content/<name>.json`;
      `loaders/news.ts` keeps reading `join(process.cwd(), "src/content/news")`.
- [ ] **Step 3:** Change the importers: `@/content/news` → `@/content/loaders/news`, and the same for the other
      four. Check none is left: `grep -rnE 'from "(@/content|\.)/(news|venues|gallery|petrklic|schedule-exceptions)"'
src scripts` prints nothing.
- [ ] **Step 4:** Update `CONTENT_READERS`, and run `pnpm test:scripts`: `linked.test.ts` passes, which proves the
      walk of the content modules still finds the loaders and the news readers.
- [ ] **Step 5:** Update the docs: the README's layout block gets the `loaders/` line of the spec's "The folder";
      `structure.md`'s table row for `src/content/` says the data is JSON at the top and the loaders are in
      `loaders/`; every `content/venues.ts`, `content/petrklic.ts`, `content/gallery.ts`,
      `content/schedule-exceptions.ts` and `news/index.ts` in `.claude/` and `docs/*.md` gets the new path.
- [ ] **Step 6:** P7. Expected comparison: nothing outside the noise list.
- [ ] **Step 7:** Commit: `refactor(content): move the content loaders to src/content/loaders`.

### Task 3: Parish (council, native priests, synod)

**Files:**

- Create: `src/lib/parish/schema.ts`, `src/lib/parish/schema.test.ts`
- Create: `src/content/{parish-council,native-priests,synod}.json` and `src/content/loaders/` loaders and tests of
  the same names
- Delete: `src/content/{parish-council,native-priests,synod}.ts` and their tests (moved)

**Interfaces:**

- Produces: loaders exporting `parishCouncil: ParishCouncil`, `councilMeetings: CouncilMeeting[]`;
  `nativePriests: NativePriest[]`; `synodFiles: SynodFile[]`. Schemas `parishCouncilFileSchema`,
  `nativePriestsFileSchema`, `synodFileSchema`.

| File                  | JSON keys → exports                                         | Stored form                                                                                              |
| --------------------- | ----------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| `parish-council.json` | `council` → `parishCouncil`, `meetings` → `councilMeetings` | as the types; `html` a string as it is                                                                   |
| `native-priests.json` | `priests` → `nativePriests`                                 | as the type; the two `${UPLOADS}` links inside `html` written out in full (`/uploads/knezi-rodaci/…pdf`) |
| `synod.json`          | `files` → `synodFiles`                                      | `href` in full, `uploadSchema`                                                                           |

Extra schema cases (P1): `meetings` not newest first is refused; two meetings of one date are refused; a `term`
whose `to` is before its `from` is refused; a synod `href` outside `UPLOADS_PATH` is refused.

- [ ] Steps: P1 to P7 for the three files, one commit:
      `refactor(content): store the council, the native priests and the synod files as JSON`.

### Task 4: Activities (activities, groups, religious education)

**Files:**

- Create: `src/lib/activities/schema.ts`, `schema.test.ts`, `src/lib/activities/photos.ts`, `photos.test.ts`
- Create: `src/content/{activities,groups,religious-education}.json`, their loaders and tests in
  `src/content/loaders/`
- Modify: `scripts/lib/upload-links/linked.ts` (`LINK_BUILDERS`: `src/lib/activities/photos.ts`)
- Delete: the three old modules

**Interfaces:**

- Produces: `groupPhotos(id: string, count: number): AlbumPhoto[]` in `src/lib/activities/photos.ts` (the N-th is
  `{ small: "/uploads/skupiny/<id>/foto-<n>-nahled.webp", large: "/uploads/skupiny/<id>/foto-<n>.webp" }`, n from
  1). `linkKeySchema` in `src/lib/activities/schema.ts`: `z.enum` of the keys of `links` (`@/content/site`).
- Produces: loaders exporting `activityGroups: ActivityGroup[]`; `groupPages: GroupPage[]`;
  `religiousEducation: ReligiousEducation`.

| File                       | JSON keys → exports                         | Stored form                                                                                                                                                                                                                                                                                                                                                                                    |
| -------------------------- | ------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `activities.json`          | `groups` → `activityGroups`                 | an activity's `href` is a key of `links` (`"href": "schola"`); the loader resolves it to `links[key]`                                                                                                                                                                                                                                                                                          |
| `groups.json`              | `groups` → `groupPages`, in today's order   | `href` a key of `links`; `photos` a count (`"photos": 19`), resolved by `groupPhotos(id, count)`; `hero.src`, `hero.small` and each video's `thumbnail` in full; `where.address` either a text or `{ "office": true, "before": "zkoušky na faře, " }` (`before` optional), resolved to `before + contacts.street`; the choir's four download items written out, each with the folder's address |
| `religious-education.json` | `religiousEducation` → `religiousEducation` | as the type; `applicationForm` and `rules` in full                                                                                                                                                                                                                                                                                                                                             |

`groups.ts` also exports `schola`, `choir`, `youth` and `catechesis`. Keep a named export only if something outside
the old module imports it (`grep -rnE '\b(schola|choir|youth|catechesis)\b' src scripts`); the equality test of P4
then compares `groupPages` alone.

- [ ] **Step 1:** `photos.test.ts`: `groupPhotos("schola", 2)` equals the two pairs above with `n` 1 and 2;
      `groupPhotos("schola", 0)` is `[]`. Run: fails. Implement. Run: passes.
- [ ] **Step 2:** Extra schema cases (P1): `"href": "schol"` is refused and the message lists the allowed keys;
      `"photos": 0` and `"photos": 1.5` are refused (a positive integer, or the key left out); `where.address` as
      `{ "office": false }` is refused; two groups with one `id` are refused.
- [ ] **Step 3:** P2 to P7 for the three files. The loader test (kept after P5) asserts that `schola`'s photos are
      `groupPhotos("schola", 19)` and that the choir's address ends with `contacts.street`.
- [ ] **Step 4:** Commit: `refactor(content): store the activities, the group pages and religious education as JSON`.

### Task 5: Camp

**Files:**

- Create: `src/lib/camp/schema.ts`, `schema.test.ts`, `src/lib/camp/photos.ts`, `photos.test.ts`
- Create: `src/content/camp.json`, `src/content/loaders/camp.ts`, `camp.test.ts`
- Modify: `scripts/lib/upload-links/linked.ts` (`LINK_BUILDERS`: `src/lib/camp/photos.ts`)
- Delete: `src/content/camp.ts`

**Interfaces:**

- Produces: `teamPhoto(slug: string): AlbumPhoto` (`/uploads/tabor/vedouci/<slug>-nahled.webp` and `<slug>.webp`)
  and `yearCover(year: number): string` (`/uploads/tabor/rocniky/<year>.webp`) in `src/lib/camp/photos.ts`.
- Produces: the loader exporting `campHero`, `nextCamp`, `campQuotes`, `campTeam`, `campContacts`, `campYears` with
  today's types.

| JSON key   | Export         | Stored form                                                                                                               |
| ---------- | -------------- | ------------------------------------------------------------------------------------------------------------------------- |
| `hero`     | `campHero`     | `src` and `small` in full                                                                                                 |
| `next`     | `nextCamp`     | as the type                                                                                                               |
| `quotes`   | `campQuotes`   | as the type                                                                                                               |
| `team`     | `campTeam`     | a member's `photo` is the slug (`"photo": "honza"`), resolved by `teamPhoto()`; `role` one of `CampRole`'s six            |
| `contacts` | `campContacts` | as the type                                                                                                               |
| `years`    | `campYears`    | `album` the full Zonerama address (the `zonerama()` helper is not kept); `cover` is `true`, resolved by `yearCover(year)` |

Extra schema cases (P1): `years` not newest first is refused; a `role` outside the six is refused; a year whose
`end` is before its `start` is refused; an `album` that is not `https://eu.zonerama.com/FarnostKurim/Album/<n>` is
refused.

- [ ] **Step 1:** `photos.test.ts` for both helpers with the addresses above. Fails, implement, passes.
- [ ] **Step 2:** P1 to P7. Commit: `refactor(content): store the camp pages as JSON`.

### Task 6: Nativity

**Files:**

- Create: `src/lib/nativity/schema.ts`, `schema.test.ts`, `src/lib/nativity/photos.ts`, `photos.test.ts`
- Create: `src/content/nativity.json`, `src/content/loaders/nativity.ts`, `nativity.test.ts`
- Modify: `scripts/lib/upload-links/linked.ts` (`LINK_BUILDERS`: `src/lib/nativity/photos.ts`)
- Delete: `src/content/nativity.ts`

**Interfaces:**

- Produces: `seasonPhoto(year: number, name: string): AlbumPhoto`
  (`/uploads/betlemy/<year>/<name>-800.webp` and `-1600.webp`) in `src/lib/nativity/photos.ts`.
- Produces: the loader exporting `nativitySeasons: NativitySeason[]`, `nativityAlbums: NativityAlbum[]`,
  `oldSiteContestResults` with today's types.

| JSON key                | Export                  | Stored form                                                                                                                                                                                                                                                                                                         |
| ----------------------- | ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `seasons`               | `nativitySeasons`       | every photo the old module builds with `photo(year, name)` is stored as its name, beside its other fields (`"photo": { "name": "novinka", "alt": "…" }`, a candidate's `"photo": "soutez-1"`); `photos` is a count, resolved to `foto-1` … `foto-<count>`; `planUrl`, `planImage` and each video's `poster` in full |
| `albums`                | `nativityAlbums`        | as the type                                                                                                                                                                                                                                                                                                         |
| `oldSiteContestResults` | `oldSiteContestResults` | as it is                                                                                                                                                                                                                                                                                                            |

The old module shares `highlights`, `walk` and `sharedScene` between seasons as constants: in JSON each season
holds its own copy, written out. One file for all seasons (the maintainer's decision; a split comes later). The
rule in the old module's comment that a released plan is never replaced goes to the loader's header.

Extra schema cases (P1): `seasons` not newest first is refused; two seasons of one year are refused; a `venue` that
is not a `VenueId` is refused (use the venue id schema of `src/lib/venues/schema.ts`); a video `url` that
`isReelUrl()` (`src/lib/nativity/videos.ts`) refuses is refused; `"photos": 0` is refused.

- [ ] **Step 1:** `photos.test.ts`: `seasonPhoto(2025, "foto-3")` equals the pair above. Fails, implement, passes.
- [ ] **Step 2:** P1 to P7. Commit: `refactor(content): store the nativity seasons as JSON`.

### Task 7: Support

**Files:**

- Create: `src/lib/support/schema.ts`, `schema.test.ts`
- Create: `src/content/{support,support-archive}.json`, their loaders and tests
- Delete: the two old modules

**Interfaces:**

- Produces: loaders exporting `support: SupportPage`; `pastProjects: PastProject[]`.

| File                   | JSON keys → exports         | Stored form                                              |
| ---------------------- | --------------------------- | -------------------------------------------------------- |
| `support.json`         | `support` → `support`       | as the type; amounts whole numbers, `null` where allowed |
| `support-archive.json` | `projects` → `pastProjects` | as the type                                              |

Extra schema cases (P1): an amount of `1.5` or `-1` is refused; a `variableSymbol` that is not digits is refused; a
`place.color` outside `ChurchColor` is refused; a past project's `years` not newest first is refused; two projects
with one `id` are refused.

- [ ] Steps: P1 to P7. Commit: `refactor(content): store the support pages as JSON`.

### Task 8: Links and chronicle

**Files:**

- Create: `src/lib/links/schema.ts`, `schema.test.ts`, `src/lib/chronicle/schema.ts`, `schema.test.ts`
- Create: `src/content/{web-links,chronicle}.json`, their loaders and tests
- Delete: the two old modules

**Interfaces:**

- Produces: loaders exporting `linkGroups: LinkGroup[]`; `chronicle: ChronicleEra[]`.

| File             | JSON keys → exports     | Stored form                                                                                                       |
| ---------------- | ----------------------- | ----------------------------------------------------------------------------------------------------------------- |
| `web-links.json` | `groups` → `linkGroups` | a group's `links` is a list of links, or `{ "from": "villages" }`, which the loader resolves to `parish.villages` |
| `chronicle.json` | `eras` → `chronicle`    | as the type                                                                                                       |

Extra schema cases (P1): a link `href` that is not `https://` is refused; `{ "from": "towns" }` is refused; two
groups with one `id` are refused; a chronicle entry whose `until` is not after its `year` is refused.

- [ ] Steps: P1 to P7. Commit: `refactor(content): store the links and the chronicle as JSON`.

### Task 9: The values in the Petrklíč and gallery loaders

**Files:**

- Modify: `src/content/petrklic.json` (new keys `texts`, `editorial`), `src/content/gallery.json` (new key
  `profileUrl`)
- Modify: `src/lib/petrklic/schema.ts`, `src/lib/gallery/schema.ts` and their tests;
  `src/content/types/petrklic.ts` (`PetrklicFile`), `src/content/types/gallery.ts` (`GalleryFile`)
- Modify: `src/content/loaders/petrklic.ts`, `src/content/loaders/gallery.ts`
- Modify: `scripts/lib/stage/petrklic.ts`, `scripts/lib/gallery/add-album.ts` and whatever else writes either file
  (`grep -rn "petrklic.json\|gallery.json" scripts --include=*.ts`), with their tests

**Interfaces:**

- Produces: `PetrklicFile = { texts: { lead: string; current: string; home: string }; editorial: { email: string;
editors: string[]; coverDesign: string }; issues: PetrklicRecord[] }`;
  `GalleryFile = { profileUrl: string; albums: Album[] }`. The loaders still export `petrklicTexts`,
  `petrklicEditorial` and `GALLERY_URL`, now read from the files.

- [ ] **Step 1: Failing schema tests.** `petrklicFileSchema` refuses a file without `texts` or `editorial`, and one
      with an empty `editors`; `galleryFileSchema` refuses a file without `profileUrl`, and a `profileUrl` that is
      not `https://www.zonerama.com/FarnostKurim/<n>`. Run: they fail.
- [ ] **Step 2: Failing writer tests.** In the tests of each command that writes one of the two files: after the
      command writes, the file still holds `texts` and `editorial` (Petrklíč) or `profileUrl` (gallery) unchanged.
      The fixtures of those tests gain the new keys. Run: they fail (the fixtures no longer parse, or the keys are
      dropped).
- [ ] **Step 3:** Extend the two types and schemas; move the three values into the JSON files (the new keys first
      in each file); make the loaders export them from the parsed file; make each writer keep every key of the file
      it read. Run both test projects: pass.
- [ ] **Step 4:** P6 for the docs that say `GALLERY_URL` or the Petrklíč texts live in the loader, then P7.
- [ ] **Step 5:** Commit:
      `refactor(content): store the Petrklíč texts and the Zonerama address in their JSON files`.

### Task 10: Final pass

- [ ] **Step 1:** `ls src/content/*.ts` lists exactly `bible-quote.ts`, `masses.ts`, `site.ts` and their tests
      (`masses.test.ts`, `site.test.ts`, `service-sheets.test.ts`). `grep -rn "UPLOADS_PATH" src/content` prints
      nothing.
- [ ] **Step 2:** `README.md` (Project layout and Content) and `.claude/rules/structure.md` and
      `content-and-time.md` describe the folder as the spec's "The folder" does, and name no deleted file:
      `grep -rnE "content/[a-z-]+\.ts" README.md .claude docs/*.md` shows only the three that stay, `loaders/` and
      `types/`.
- [ ] **Step 3:** The spec's status line becomes "implemented", with the date. Commit only if a file changed:
      `docs(content): describe the JSON content and its loaders`.
- [ ] **Step 4:** Tell the maintainer the work is ready for review and that nothing was released.

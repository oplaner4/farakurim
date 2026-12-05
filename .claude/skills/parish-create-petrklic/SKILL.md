---
name: parish-create-petrklic
description: Add a new issue of the Petrklíč parish newsletter from its PDF, then publish. Use whenever the user brings a new Petrklíč, zpravodaj or newsletter PDF. An issue already on the site is corrected with parish-correct-petrklic.
---

# Create a Petrklíč issue

`pnpm stage-content petrklic` stages the issue's PDF and images for upload and adds the issue. The newest issue is the
current one (aktuální číslo): the Petrklíč page shows its pages in the viewer and the homepage card shows its cover.

A new current issue is also announced on the Aktuality page: the script drafts the event (the cover as its poster, the
PDF attached), and you add a short summary of the issue. The announcement is a long-term event (`longTerm: true`), so
it stays out of the calendars and has no "Přidat do kalendáře".

## 1. Read the PDF

The user gives at least a file name; without a folder, look in `~/Downloads/`. Read page 1 with the `Read` tool
(`pages: "1"`) for the year and the number within the year: the cover usually says them ("1/2026", "Velikonoce
2026"). If the cover does not give both, ask the user for them before going on; never guess them.

## 2. Confirm with the user

Check the issue from step 1 and get the page count:

```sh
pnpm stage-content petrklic "<source>" --year <year> --number <number> --check
```

It prints the folder it would stage (named by the id), the page count and where the issue would go, and refuses an
issue already added.

The issue is taken as a regular one: tell the user that a special issue needs them to say so, which sets the note
(`"mimořádné"` for an extra issue, `"1. část"` or `"2. část"` for an issue in two parts). The note changes the id, so
when they name one, run `--check` again with `--note "<note>"`. A refused issue may be a special one (a
`"mimořádné"` issue shares its number with a regular one): say so when you report the refusal.

Then show:

- **year** and **number** within the year, from step 1.
- **note**, only for special issues.
- **id**, as `--check` printed it: computed from the year, number and note (`2026-2`, `2026-3-mimoradne`,
  `2026-1-2-cast`). It names the PDF and the images.
- **pageCount**, as `--check` printed it.

Wait for the user's yes or corrections to these before staging anything.

## 3. Stage the PDF and render the images

```sh
pnpm stage-content petrklic "<source>" --year <year> --number <number> [--note "<note>"] --draft-event <scratchpad>/record.json
```

It stages the PDF, renders the cover and every page, adds the issue and runs the Petrklíč test. It says whether the
issue is now the current one: an older issue goes lower in the list. Its last line is about the announcement:

- `Wrote the draft of the new event <id> to …`: go on with step 4.
- `No draft event: … is not the current issue`: an older issue is not announced; go to step 5.
- `tell: the event <id> already exists: no draft written`: the issue was already announced; tell the user and go to
  step 5.

## 4. Announce the issue

The draft in `record.json` holds the `id` (`petrklic-<issue id>`), the `title` (`Petrklíč 2/2026`), today as `start`,
an `end` three months later (it then moves to the archive), the parish's usual `text`, `longTerm: true`, the cover as
`poster` and the PDF in `attachments`. Keep these as they are, and leave out `pinned` unless the user asks for
"Doporučujeme".

Read the issue's text (`pdftotext -layout uploads/petrklic/<issue id>/petrklic-<issue id>.pdf -`) and add, in Czech:

- `lead`: one inviting sentence about this issue (its season or main theme), under the detail page's title.
- `body`: what the issue holds, from its contents or its main articles, as the issue names them:
  `<p>V tomto čísle najdete:</p><ul><li>…</li></ul>`, 3–6 items, no links. Do not invent or judge: name what is there.

Check it:

```sh
pnpm add-event <scratchpad>/record.json --check
```

Show the user the `title`, the `lead`, the `body`, the `start` and the `end` (say it is a guess at the next issue's
release, which they may change), and that the cover is the poster and the PDF the attachment. Wait for the user's yes
or corrections, then add it:

```sh
pnpm add-event <scratchpad>/record.json
```

A refusal is handled as in **`parish-create-event`** ("When a command refuses").

## 5. Publish

Follow **`parish-publish-content`**.

## Common mistakes

- Staging (without `--check`) before the user confirms: an abandoned issue would go out with the next release.
- Writing the announcement by hand, or changing its `id`, `poster` or `attachments`: the draft's paths and size are
  the staged issue's, and a correction finds the announcement by them.
- Removing `longTerm: true`: the announcement would go into the Události calendar.
- Summarising beyond the issue's own contents (opinions, facts the issue does not say).

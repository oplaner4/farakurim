---
name: parish-correct-service-sheet
description: Correct a week's service sheet (the "pořad bohoslužeb" or "ohlášky") already on the site - fix its services, intentions or announcements, or replace its PDF, then publish. Use whenever the user brings a corrected or replaced service sheet ("pořad bohoslužeb", "ohlášky") DOCX or PDF, or says a service, intention or announcement of a published week is wrong. A new week is added with parish-create-service-sheet.
---

# Correct a service sheet

Never edit a sheet in `src/content/service-sheets.json` by hand: a correction reruns a command with a corrected
record, which replaces the sheet of the same week.

## 1. Pick the flow

- **a) A corrected document** (the DOCX, or the week's PDF): its heading ("od … do …") gives the week, and its PDF
  goes on the site with the corrected record (`pnpm stage-content sheet --corrected`).
- **b) A correction in words** (no file): the user's words give the week, and only the record changes; the PDF on
  the site stays (`pnpm replace-sheet`).

Either way the corrected record starts from the week's sheet in `src/content/service-sheets.json`: write
`record.json` in the session's scratchpad (never in the repo) from it, its `days` and `announcements` only, without
`validFrom`, `validTo` and `rev` (the scripts set them), and change only what is wrong. The sheet holds the fixes no
document has (`<strong>`, categories, `newsId`). A week no longer in the file (the scripts remove the sheets before
the current one) cannot be corrected.

The fields follow **`parish-create-service-sheet`** step 2 (rows, `mass` and `service`, privacy, announcements). A
cancelled or moved service changes the week's `rows` only.

## 2a. Write the corrected record (with a document)

- **A DOCX:** draft its week (also `--from` and `--to` when the week is not the DOCX's newest) to `draft.json`, never
  to `record.json`, which holds the sheet. The draft is the only reading of the DOCX, as
  **`parish-create-service-sheet`** step 1 says, and it also lists the events a new announcement can link (for
  `newsId`):

  ```sh
  pnpm stage-content sheet draft "<docx>" --corrected --out <scratchpad>/draft.json
  ```

  Then write `record.json` from the sheet of the draft's week, compare the draft with it and take over only the
  differences in the text, keeping the sheet's fixes.

- **A PDF of the week:** read [`pdf.md`](pdf.md) beside this file instead.

## 2b. Write the corrected record (in words)

Take the sheet of the week the user names, or the one whose `validFrom`…`validTo` holds the date of the service or
announcement they mean, write `record.json` from it and change those rows or announcements.

## 3a. Check (with a document)

With a DOCX, also `--from` and `--to` when the week is not its newest:

```sh
pnpm stage-content sheet "<source>" --record <scratchpad>/record.json --corrected --check
```

## 3b. Check (in words)

```sh
pnpm replace-sheet <scratchpad>/record.json --from <validFrom> --to <validTo> --check
```

It also prints what differs from the sheet (`Changed: …`): each day's changed fields and rows (`2026-11-10 row 2`,
`added 2026-11-10 row 3`, `removed 2026-11-11 row 1`) and announcements (`announcement 2`). It must list only what
you meant to change: anything else there means the record was not copied from the sheet.

## 4. Confirm with the user

Show the user what changes (day by day, the rows and announcements that differ) and, with a document, that its PDF
replaces the one on the site.

Wait for the user's yes or corrections to these before staging anything.

## 5. Stage

Run the command of step 3a or 3b without `--check`. It replaces the sheet of the same week and runs the service sheet
test.

## 6. Publish

Follow **`parish-publish-content`**. The release brings the "Bohoslužby" calendar in line: its preview lists the changes.

## Unattended run and comment run

Only when the prompt says the run is **unattended**: read
[`parish-create-service-sheet/unattended.md`](../parish-create-service-sheet/unattended.md) ("Unattended correction").
Only when it says the run is a **comment run**: read [`comment-run.md`](../../content-pr/comment-run.md) (the run, the
report and "Service sheets"). Follow it on top of the steps above. A local run never needs either.

## Common mistakes

- Editing a sheet in `service-sheets.json` by hand instead of rerunning the command with a corrected record.
- Rewriting the whole record from the draft or the PDF and losing earlier fixes (a category, a `newsId`): start
  from the sheet.
- Drafting to `record.json`: the draft overwrites the record built from the sheet. Draft to `draft.json`.
- Leaving out `--corrected` with a corrected PDF or DOCX.
- Running `replace-sheet` with a corrected document: the record changes, but the old PDF stays on the site.
- Putting `validFrom`, `validTo` or `rev` into `record.json`: the script reads the dates from the heading and sets
  `rev`.

---
name: parish-correct-petrklic
description: Correct a Petrklíč issue already on the site - replace its PDF, or fix a wrong year, number or note, then publish. Use whenever the user brings a corrected, fixed or replaced Petrklíč PDF, or says an issue's year, number or note is wrong. A new issue is added with parish-create-petrklic.
---

# Correct a Petrklíč issue

The id comes from the year, number and note (`2026-2`, `2026-3-mimoradne`). A released file is never
replaced, so `pnpm stage-content petrklic --corrected` stages a corrected PDF of a released issue in a new folder.

The issue's announcement on the Aktuality page (the event that links its PDF or cover) must follow it: with
`--draft-event`, the script drafts it with the new PDF and cover and, for a new year, number or note, the issue's new
label in its title, the PDF's label and the poster's alt. The event keeps its `id`: it is its URL.

## 1. Find the issue

Take the issue the user names (or the corrected PDF's cover shows) from `src/content/petrklic.json`: its year, number
and note. When it fits several issues or none, list the candidates (id, year, number, note) and ask.

## 2. A corrected PDF

```sh
pnpm stage-content petrklic "<source>" --year <year> --number <number> [--note "<note>"] --corrected --draft-event <scratchpad>/record.json --check
```

It refuses an issue that is not added. Show the user the id, the folder it would stage, the rev and the page
count it prints (next to the record's old `pageCount`), and the announcement it would update
(`Would write the draft of the corrected event <id> to …`).

Wait for the user's yes or corrections to these before staging anything. Then stage it without `--check`:

```sh
pnpm stage-content petrklic "<source>" --year <year> --number <number> [--note "<note>"] --corrected --draft-event <scratchpad>/record.json
```

It renders the cover and pages again and updates the issue. Then update the announcement (step 4).

## 3. A wrong year, number or note

A new year, number or note changes the id, and with it the issue's folder. Stage the issue again under the new id
from its own PDF (`<old id>` is the id from step 1):

```sh
pnpm stage-content petrklic --from <old id> --year <year> --number <number> [--note "<note>"] --draft-event <scratchpad>/record.json --check
```

Show the user the old and new id, the folder it would stage, the page count it prints and the announcement it would
update. Wait for the user's yes or corrections, then run it without `--check`. It moves the record, removes an
unreleased old folder, and prints a `tell:` line when a released one stays online (tell the user) and a `next:` line
for each `public/.htaccess` redirect to the old PDF (make that change). Then update the announcement (step 4).

## 4. Update the announcement

When the stage command wrote `Wrote the draft of the corrected event <id> to …`, the draft is the announcement with
the new PDF and cover. For a new year, number or note, also read its `lead` and `body` for the old issue's label
and fix them; change nothing else (never the `id`). Check it:

```sh
pnpm replace-event <scratchpad>/record.json --check
```

It names the fields that change. When they are only the PDF, the cover, their labels and the title, the user's yes
from step 2 or 3 covers them: run it without `--check`. When you changed the `lead` or `body`, show them and wait
for the user's yes first.

For each `next: correct the event <id> too: it links …` line, another event links the old PDF: correct it with
**`parish-correct-event`**. An issue without an announcement prints neither line: there is nothing to update.

## 5. Publish

Follow **`parish-publish-content`**.

## Common mistakes

- Replacing the PDF in an issue's folder by hand: a released file is never replaced, so stage it with `--corrected`.
- Staging a corrected PDF without `--corrected`: it is refused as an issue already in the file.
- Renaming the record's id without renaming its folder and PDF: the covers, the viewer and the download break.
- Staging without `--draft-event`: the announcement keeps the old PDF (the script then says
  `next: pass --draft-event … to draft the event <id>, which links …`). Staging again no longer finds it, as the issue
  already has its new folder: correct the event with **`parish-correct-event`**, pointing its poster and PDF at the
  issue's new folder.
- Changing the announcement's `id` with the issue's: shared links to the event would break.

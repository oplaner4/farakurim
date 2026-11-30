---
name: parish-correct-event
description: Correct an event (an "aktualita") already on the site - fix its text, date, time, place, programme or links, replace or add its poster or an attachment, or make another attachment its poster (or remove the poster), then publish. Use whenever the user says an event ("aktualita") is wrong or has changed (new time or place), brings a corrected poster or invitation ("plakát", "pozvánka"), wants to add a file to an event already there, or says its poster is the wrong file or should go. A cancelled or postponed event, or a dropped meeting of a series, is handled by parish-cancel-event, a new event is added with parish-create-event, the pin is moved with parish-pin-event.
---

# Correct an event

A corrected record goes in with `pnpm replace-event`, a corrected or added file with
`pnpm stage-content event --corrected`, and another poster with `pnpm event-poster`.

## 1. Find the event

The records are in `src/content/news/<year>/<MM>.json`, in the file of their **start** month. Look for the event
the user names (title, date, place) and take its `id`. When the description fits several events or none, list the
candidates (id, title, dates) and ask.

The `id` never changes: it is the detail page's URL, in shared links and in the Události calendar. It holds the
start year, so a start in another year cannot be corrected: tell the user so and stop.

## 2. Write the corrected record

Draft the record as it stands into the session's scratchpad (never into the repo):

```sh
pnpm replace-event --draft <id> --out <scratchpad>/record.json
```

The draft is the whole record, with its `poster`, `attachments`, `published` and `pinned`. Edit it and change only
what is wrong:

- a corrected poster or invitation: read it as **`parish-create-event`** step 1 reads a source, compare it
  with the record and take over every difference;
- a correction the user describes: change those fields;
- a cancellation, a postponement or a dropped meeting: stop and follow **`parish-cancel-event`** instead.

The fields follow **`parish-create-event`** step 2, and a programme, links, a registration or a series are filled as
[its examples](../parish-create-event/examples.md) show. A changed `place` takes its venue again as
**[`parish-manage-venues`](../parish-manage-venues/SKILL.md)** section A says (a new venue or alias written after the
yes, before the record), and the old `venue` goes when it no longer fits. `--check` names `venue` among the `Changed:`
fields.

## 3. Check

Only the record changes:

```sh
pnpm replace-event <scratchpad>/record.json --check
```

Corrected or added files, only those: with `--id <id>`, the record on the site; with a corrected record, `--record`
instead (the id is the record's):

```sh
pnpm stage-content event "<source>" "<label>" ["<source>" "<label>" …] --corrected (--record <scratchpad>/record.json | --id <id>) --check
```

A file replaces the attachment with the same `label`, so take the label from `attachments`; another label adds a
file at the end. The other attachments stay. The poster is rendered again when the file it was made from is
corrected; otherwise it changes only as below. The check also reads the QR codes on the files: a link one leads to
that is missing from `links` (`tell: … which is not in links`) goes into the corrected record's `links`, as
`parish-create-event` step 3a says.

Another attachment (an image or PDF) as the poster, or no poster:

```sh
pnpm event-poster <id> "<label>" --check   # or: pnpm event-poster <id> --none --check
```

When it refuses with `next: pnpm pull-uploads` (the attachment's file is not here), run that first.

They all print the fields that change (`Changed: …`); the stage command also the files it would stage, the poster
command the poster it would render.

## 4. Confirm with the user

Show the user each changed field as old → new, and each file with whether it changes the poster. The
`Changed:` line must list only the fields you meant to change: another field there means the draft was edited
beyond the correction.

Wait for the user's yes or corrections to these before replacing or staging anything.

## 5. Replace

Run the step 3 command without `--check`. The release brings the Události calendar in line.

## 6. Publish

Follow **`parish-publish-content`**.

## Comment run

Only when the prompt says the run is a **comment run** on an events PR: read
[`comment-run.md`](../../content-pr/comment-run.md) (the run, the report and "Events") and follow it on top of the steps
above. A local run never needs it.

## Common mistakes

- Editing a record in `src/content/news/` by hand instead of `pnpm replace-event`.
- Writing `record.json` from scratch or copying it from the month file instead of `--draft`: the poster,
  attachments or `published` get lost (see `Changed:`).
- Changing the `id`: shared links and the calendar link break.
- Changing `pinned` in `record.json`: it is refused; pin with **`parish-pin-event`**.
- Staging a corrected file under another label: the old attachment stays next to the new one.
- Changing `poster` in `record.json` by hand instead of `pnpm event-poster`: its WebP would not exist.
- Removing or reordering attachments with the stage command: change `attachments` in `record.json` and run `pnpm
replace-event`.
- Changing, moving or deleting the Události event by hand after a date change: the release moves it.
- Moving a postponed event to its new date as a plain correction: a postponement needs its `change`, with
  **`parish-cancel-event`**.

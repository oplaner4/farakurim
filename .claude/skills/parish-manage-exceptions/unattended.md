# Schedule exceptions in CI runs

Only for a run whose prompt says it is **unattended** (`content-change.yml`) or a **comment run** on a content
changes PR (`content-fix-run.yml`). A local run never reads this file: it follows **`parish-manage-exceptions`** as
written. These runs follow it too, with the changes below.

## Runs nobody answers

An unattended content change run (`content-change.yml`, `parish-change-content`) takes a schedule exception from a
mail with **Add or correct**, **Remove** and **Move** as written, but nobody answers: the PR's review is the user's
yes. The run never asks and never waits, and skips **Publish**.

- **Add or correct:** `pnpm add-exception --draft <YYYY-MM-DD> --out <scratchpad>/exception.json`, edit the draft,
  then `pnpm add-exception <scratchpad>/exception.json --check` and `pnpm add-exception <scratchpad>/exception.json`.
- **Remove:** `pnpm add-exception --remove <YYYY-MM-DD> --check`, then `pnpm add-exception --remove <YYYY-MM-DD>`.
- **Move:** both `--check` runs first, then the remove and the add, as **Move** says.
- Run each command with `--check` first and without waiting for a yes; the scratchpad is the prompt's.
- A date a service sheet covers, or a past one, is refused by the command: the request goes to the report's
  `refused`, its reason the refusal's first line (`the sheet … covers <date>`) and, for a covered date, what its
  `next: correct the sheet …` line says: the week is corrected with `parish-correct-service-sheet`.
- A day, time or place the mail leaves unclear is a blocking question in the report, as `parish-change-content`
  says; the change's `file` is `schedule-exceptions.json`.

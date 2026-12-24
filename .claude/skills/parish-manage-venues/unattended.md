# Venues in CI runs

Only for a run whose prompt says it is **unattended** (`events.yml`, `content-change.yml`) or a **comment run**
(`content-fix-run.yml`). A local run never reads this file: it follows sections A to D of **`parish-manage-venues`**
as written. These runs follow them too, with the changes below.

## Runs nobody answers

An unattended events run (`events.yml`) and a comment run on an events PR (`content-fix-run.yml`) take an event's
venue with sections A to C, but nobody answers: the PR's review is the user's yes. The PR body lists each venue and
alias the change adds, with its pin link, from the venue list itself; a question (or the comment run's reply) shows
the rest.

- Take a listed venue when the source names it by its name or an alias (case and word endings aside), or plainly
  means it: then add the source's building text as its alias (section C).
- Add a new venue (section B) only when one candidate is plainly the building: its name is the source's building, or
  it is the address the source gives. In a comment run, a venue, an alias or a Mapy.com link the comment names is the
  maintainer's yes.
- Anything less certain (several candidates, none, an approximate link): leave `venue` out and write a question
  (`blocking: false`) with the candidates and their pin links.
- Never change a venue (section D) in these runs: the PR refuses the whole change.

An unattended content change run (`content-change.yml`) and a comment run on a content changes PR carry out a request
about a venue itself, with sections B to D; again the PR's review is the user's yes. The PR body lists what the list
gains and each venue changed as `old → new` with what uses it, from the venue list itself.

- Add a venue (section B) or an alias (section C) the request asks for, by the rules above: a new venue only when one
  candidate is plainly the building.
- Change a venue (section D) only when the request names a listed venue and states its new name or address: run
  `pnpm venue set` with `--check`, read every line against the request, then run it without. A move takes the
  candidate that is plainly the address the request gives.
- Anything less certain (which venue, several candidates, none, an approximate link) changes nothing: the request is
  refused, the reason naming the candidates' pin links or what is missing. So is a change `pnpm venue set` refuses,
  the reason being its first line.
- A `tell:` line of `set` (a church's name and address are every upcoming service's location in the Bohoslužby
  calendar; the parish office's address and map show across the site) goes into the change's `summary` in a few words.
- Never remove a venue or an alias: the PR refuses the whole change.

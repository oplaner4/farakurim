// pnpm content-pr: the branch a content mail run commits to, and the checks between the agent's run and the commit of
// a content PR, run by the mail workflows (service sheet, events) and the comment fix on a fresh checkout. The agent
// runs `check` on its own report (the "Unattended run" and "Comment run" sections of the content skills); no skill uses
// the other actions.
//
// `branch` chooses the branch of a mail run before the agent's step and writes it to the step outputs file
// `--outputs` (GITHUB_OUTPUT) as `branch`, `base` (the commit the change is based on), `pr`, `report_run` and
// `report_name`, and prints it. A sheet run continues the newest open PR of this repo on a `service-sheet/` branch:
// `base` is that branch's head on origin, `report_*` its stored report as `stored` finds it, and a PR without one fails
// with "close the PR and send the sheet or event again" (a second PR would conflict with it); it reads the GitHub API
// with GH_TOKEN for GITHUB_REPOSITORY. Otherwise (and always for events) it names a new branch `<prefix><date>` after
// `--date` (today in Prague when that is not a date), adding `-2`, `-3`, … while origin has the name; `base` is HEAD,
// the other three are "".
//
// Every action but `branch` and `stored` reads a JSON report: a stored one (scripts/lib/content-pr/report-schema.ts),
// or with `--run` the agent's of a mail run (agent-report-schema.ts), which the script completes with what the change
// shows: the report's kind, a published item's outcome, a published week's dates (from the working tree against HEAD)
// and the new questions' ids.
// `check` reads it as `apply` does and prints `The report is valid.`, or fails with each issue as `<path>: <message>`.
// A sheet run's report (one week and its question updates) is merged into the PR's report given by `--previous` (none
// on the PR's first run); a previous report that is missing or that the schema refuses fails with "close the PR and
// send the sheet or event again". An events run's refused events are checked against the known events given by
// `--known` (pnpm event-mail known): a duplicate must be of a known event where it says, a correction of a known event
// or one on the site; and a mail with correction words (`--corrections`, pnpm event-mail corrections) needs an event
// refused as a correction or a report-level question "correction words" saying why it corrects none. `--fix` adds a
// comment fix's result (fix.json) beside the full report, and `--original` the PR's report the fix corrected in place: the corrected one may differ from it only where a fix may change it (an open question resolved
// with its answer; the origin of an event whose record the working tree changes against HEAD), else each difference
// is an issue. The fix result's `fixMessage` must be one line starting with `fix(content): ` that commitlint accepts
// (each refused rule is an issue), so the agent corrects it in its run. A change run's or fix's report `file`s must be
// the files the whole change touches, as `apply` checks them (the working tree against the merge base with `--base`,
// HEAD by default for a run), so the agent fixes a mismatch in its run (`changes: <problem>`).
//
// `stored` prints `<runId> <name>` of the PR's newest stored report artifact (`content-report-<sha>` of the newest
// commit that has one, trusted and live), or nothing; it reads the GitHub API with GH_TOKEN for GITHUB_REPOSITORY.
//
// `apply` reads the report as `check` does; with `--fix`, the fix result's `outcome` must agree with whether the patch
// changes anything. It applies the patch (checking a fix's report against `--original` as `check` does), only if it touches nothing but the kind's content files (sheets:
// src/content/*.json; events: the news month files and the venue list), then checks the report against the whole PR
// (the checkout against its merge base with `--base`): every week the PR adds or changes is `created` or `corrected`
// and the reverse, the events it adds are exactly the `created` ones. A mismatch undoes the patch and fails. It writes
// the final report to `<out>/report.json` and prints `{ changed, draft, message, fix? }` (with `--outputs`, also written
// to that step outputs file, `fix` "" without one): `draft` when an open
// question blocks, `message` the PR's commit message named from the change (the kind's default when commitlint
// refuses it), `fix` (with `--fix` and a change) the fix's commit message: the result's `fixMessage` when it passes
// `check`'s rules, else one named from what the fix changed, else the default. Each refused message is a warning
// naming the rules it breaks. `body` prints the PR body rendered from a final report with what the
// checkout publishes against its merge base with `--base` (a week's announcements or what changes in it, a created
// event's title from its record, the new venues and aliases), the Události lines that need a person (`--calendar`, the
// output of `pnpm calendar-sync --calendar events --problems`) and the footer (with `--fix`, naming the run as the last
// correction). `summary` prints the job summary (the mail's lines, what became of the sheet or mail, the weeks or
// events, a created one named by its record in the checkout, and what the maintainer must do) from the step results the
// workflow passes in the environment (FETCHED, SUMMARY, HANDLED, JOB_RESULT, AGENT, DOWNLOAD, APPLY, CHANGED,
// PR_OUTCOME, PR_ACTION, PR_URL; sheet: NO_DOCX, NO_WEEK, UNHANDLED, and WEEK_FROM, WEEK_TO, SKIPPED_FROM,
// SKIPPED_TO for the DOCX's newest week a dated subject left out; events: INCOMPLETE, KNOWN_DKIM) and the report (a
// stored one, else the agent's on its own, else none), and fails when the maintainer must act without a PR to look
// at: the left-out week counts only when nothing changed and the checkout's service sheets lack it.
//
// `newer-week` comments on the PR of PR_URL that the sheet mail run left out the DOCX's newest week (WEEK_FROM, WEEK_TO,
// SKIPPED_FROM and SKIPPED_TO; all five in the environment and required): whether the checkout's service sheets hold it, and
// whether it is likely the week meant. Once per left-out week: a comment with its marker stays the only one. It
// writes with GH_TOKEN for GITHUB_REPOSITORY.
//
// Usage: pnpm content-pr check --kind <sheet|events|change>
//                              [--run [--previous <report.json> | --known <known.json> --corrections <words.json>]]
//                              [--fix <fix.json> --original <report.json>] [--base <ref>] <report.json>
//        pnpm --silent content-pr stored --pr <n>
//        pnpm --silent content-pr branch --kind <sheet|events|change> [--date <date>] --outputs <file>
//        pnpm --silent content-pr apply --kind <sheet|events|change> --base <ref> --out <dir> [--outputs <file>]
//                                       [--run [--previous <report.json> | --known <known.json>
//                                       --corrections <words.json>]]
//                                       [--fix <fix.json> --original <report.json>]
//                                       <report.json> <content.patch>
//        pnpm --silent content-pr body --kind <sheet|events|change> --base <ref> --run-url <url> [--calendar <file>] [--fix]
//                                      <report.json>
//        pnpm --silent content-pr summary --kind <sheet|events|change> <report.json>
//        pnpm --silent content-pr newer-week
//
// Options: --kind      the content of the PR: sheet (service sheets), events or change (other content files)
//          --run       the report is the agent's of a mail run, a sheet's merged into --previous
//          --previous  the PR's stored report, as `stored` finds it (with --run, sheet only)
//          --known     the known events, as `pnpm event-mail known` writes them (with --run, events only; required)
//          --corrections  the mail's correction words, as `pnpm event-mail corrections` writes them (with --run,
//                      events only; required)
//          --fix       check, apply: a comment fix's result file; body: the body of a comment fix
//          --original  check, apply: the PR's report the comment fix corrected (with --fix)
//          --base      the ref whose merge base with HEAD the PR's facts are checked against, and the body's content
//                      compared with (origin/main); check: a change report's files (with --kind change and --run,
//                      HEAD by default, or --fix, required)
//          --out       the folder `apply` writes the final report.json to
//          --outputs   the step outputs file (GITHUB_OUTPUT) `branch` and `apply` write their result to
//          --date      the mail's date, which a new branch is named after
//          --pr        the PR number
//          --run-url   this run's URL, named in the body's footer
//          --calendar  the events that need a person in Události, shown in the body
import { runCommand } from "./lib/command";
import { execute, parseCommand } from "./lib/content-pr/command";

runCommand("content-pr", import.meta.url, parseCommand, execute);

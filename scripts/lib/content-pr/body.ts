// The body of a content PR: the rendered report, the calendar lines that need a person (Události for events,
// Bohoslužby for a change), and the footer naming the workflow and where the staged files are.

import type { Kind } from "../content-release/plan";

/** Each kind's workflow, what it stages (none for a change, which uploads nothing) and the calendar it checks. */
const FOOTER = {
  sheet: { workflow: "the service sheet workflow (`service-sheet.yml`)", files: "staged PDFs", calendar: "Události" },
  events: { workflow: "the events workflow (`events.yml`)", files: "staged files", calendar: "Události" },
  change: { workflow: "the content changes workflow (`content-change.yml`)", files: null, calendar: "Bohoslužby" },
} as const satisfies Record<Kind, { workflow: string; files: string | null; calendar: string }>;

export type BodyOptions = {
  kind: Kind;
  /** The report, without its header lines. */
  report: string;
  /** This run's URL. */
  runUrl: string;
  /** What `pnpm calendar-sync … --problems` printed: the events that need a person in the kind's calendar. */
  calendar?: string;
  /** A comment fix's body: the footer names the run as the last correction. */
  fix?: boolean;
};

export function pullBody({ kind, report, runUrl, calendar, fix = false }: BodyOptions): string {
  const { workflow, files, calendar: calendarName } = FOOTER[kind];
  const run = fix ? "last correction" : "this run";
  const events = calendar?.trim()
    ? [
        `## ${calendarName}`,
        "",
        `Needs a person in ${calendarName} before the merge (an \`ask:\` event stays out of the calendar until then):`,
        "",
        "```text",
        calendar.trim(),
        "```",
        "",
      ]
    : [];
  return [
    report.trim(),
    "",
    ...events,
    "---",
    "",
    `Opened by ${workflow}. Squash merge to publish: the merge releases the site.`,
    "Comment `/fix …` in this conversation to correct it (`content-fix-run.yml`).",
    files
      ? `The ${files} are in the artifact \`content-uploads-<sha>\` of each commit; ${run}: ${runUrl}`
      : `${fix ? "Last correction" : "This run"}: ${runUrl}`,
    "",
  ].join("\n");
}

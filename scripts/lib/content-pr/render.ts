// Renders the JSON report of a content PR as the Markdown the PR body shows, with what the content publishes
// (published.ts): one section per published week (oldest first, a correction marked in its heading) or event, then,
// for events, the new venues and aliases, the items not published with why, the report-level questions and, for
// events, the dropped attachments. A change report shows one section per file it changes, then the new and changed
// venues, the requests not carried out, the report-level questions and the ignored attachments.

import { CHANGE_FILES } from "../change-content/files";
import { NOTHING_PUBLISHED, type Published } from "./published";
import { isPublished, itemLabel, outcomeText } from "./report";
import type { ChangeReport, EventEntry, EventOutcome, Question, Report, WeekEntry, WeekOutcome } from "./report-schema";

function questionLine({ id, blocking, status, where, text, proposal, answer }: Question): string {
  const parts = [`- **${id}** (${blocking ? "blocking" : "non-blocking"}, ${status}) ${where}: ${text}`];
  if (proposal) parts.push(`proposal: ${proposal}`);
  if (answer) parts.push(`answer: ${answer}`);
  return parts.join(" — ");
}

/** The blocks of a section (each a list of lines), joined by a blank line. */
function section(label: string, head: string[], body: string[], extra: string[][], questions: Question[]): string {
  const blocks = [[`## ${label}`, ...head], body, ...extra];
  if (questions.length > 0) blocks.push(["### Questions", ...questions.map(questionLine)]);
  return blocks
    .filter((block) => block.length > 0)
    .map((block) => block.join("\n"))
    .join("\n\n");
}

function weekSection(label: string, week: WeekEntry, published: Published): string {
  const heading = week.outcome.kind === "corrected" ? `${label} (correction)` : label;
  const note = week.senderNote?.length ? [["### Sender's note", ...week.senderNote.map((line) => `- ${line}`)]] : [];
  return section(heading, [], published.week(week), note, week.questions);
}

function eventSection(label: string, event: EventEntry): string {
  return section(label, [], event.origin ? [event.origin] : [], [], event.questions);
}

type Unpublished = { label: string; outcome: WeekOutcome | EventOutcome; questions: Question[] };

/** The items not published, one line each with why, and their questions below it. */
const unpublishedSection = (items: Unpublished[]): string =>
  [
    "## Not published",
    ...items.flatMap(({ label, outcome, questions }) => [
      `- ${label}: ${outcomeText(outcome)}`,
      ...questions.map((question) => `  ${questionLine(question)}`),
    ]),
  ].join("\n");

const questionsSection = (questions: Question[]) => ["## Questions", ...questions.map(questionLine)].join("\n");

/** A file's heading: its name with a capital, then the file: `The links (`web-links.json`)`. */
function fileHeading(file: string): string {
  const name = CHANGE_FILES[file]?.name ?? file;
  return `## ${name.charAt(0).toUpperCase()}${name.slice(1)} (\`${file}\`)`;
}

/**
 * The change report: a section per file (in the report's order), each change with its questions below it, then what
 * the venue list gains or changes (`venues`).
 */
function renderChange(report: ChangeReport, venues: string[]): string {
  const files = [...new Set(report.changes.map((entry) => entry.file))];
  const sections = files.map((file) =>
    [
      fileHeading(file),
      ...report.changes
        .filter((entry) => entry.file === file)
        .flatMap(({ where, summary, origin, questions }) => [
          `- **${where}**: ${summary} (${origin})`,
          ...questions.map((question) => `  ${questionLine(question)}`),
        ]),
    ].join("\n"),
  );
  if (venues.length > 0) sections.push(["## New and changed venues", ...venues].join("\n"));
  if (report.refused.length > 0) {
    sections.push(
      ["## Not changed", ...report.refused.map(({ request, reason }) => `- ${request}: ${reason}`)].join("\n"),
    );
  }
  if (report.questions.length > 0) sections.push(questionsSection(report.questions));
  if (report.ignoredAttachments.length > 0) {
    sections.push(["## Ignored attachments", ...report.ignoredAttachments.map((line) => `- ${line}`)].join("\n"));
  }
  return sections.join("\n\n");
}

/** The report as Markdown, with what the content publishes (`published`: nothing for a body without the content). */
export function renderReport(report: Report, published: Published = NOTHING_PUBLISHED): string {
  if (report.kind === "change") return renderChange(report, published.venues);
  const sections: string[] = [];
  const unpublished: Unpublished[] = [];
  if (report.kind === "sheet") {
    report.weeks
      .map((week, index) => ({ week, label: itemLabel(report, index) }))
      .sort((a, b) => a.week.validFrom.localeCompare(b.week.validFrom))
      .forEach(({ week, label }) => {
        if (isPublished(week.outcome)) sections.push(weekSection(label, week, published));
        else unpublished.push({ label, ...week });
      });
  } else {
    report.events.forEach((event, index) => {
      const label = itemLabel(report, index, published.eventTitle);
      if (isPublished(event.outcome)) sections.push(eventSection(label, event));
      else unpublished.push({ label, ...event });
    });
    if (published.venues.length > 0) sections.push(["## New venues and aliases", ...published.venues].join("\n"));
  }
  if (unpublished.length > 0) sections.push(unpublishedSection(unpublished));
  if (report.questions.length > 0) sections.push(questionsSection(report.questions));
  if (report.kind === "events" && report.droppedAttachments.length > 0) {
    sections.push(["## Dropped attachments", ...report.droppedAttachments.map((line) => `- ${line}`)].join("\n"));
  }
  return sections.join("\n\n");
}

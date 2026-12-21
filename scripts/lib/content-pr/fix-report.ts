// Compares a comment fix's corrected report with the PR's report the fix started from. The fix may resolve an open
// question with an answer, change the origin of an event whose record it changed, and change, add or remove the
// entries of a change report (the whole PR's check then holds them to the files); every other difference is an issue,
// `<dotted path>: <message>`. What the content publishes (a created event's title, a week's announcements, new
// venues) is not in the report: the PR body reads it from the content.

import { readFileSync } from "node:fs";
import { isDeepStrictEqual } from "node:util";
import { contentChanges, type ContentChanges } from "./changes";
import { RESEND } from "./report-files";
import {
  parseReport,
  ReportError,
  type ChangeReport,
  type EventsReport,
  type Question,
  type Report,
  type SheetReport,
} from "./report-schema";

type Issues = string[];

/** Flags each of `fields` that differs between `before` and `after`, at `path`. */
function sameFields<T extends object>(path: string, before: T, after: T, fields: (keyof T)[], issues: Issues): void {
  for (const field of fields) {
    const at = path ? `${path}.${String(field)}` : String(field);
    if (!isDeepStrictEqual(before[field], after[field])) issues.push(`${at}: may not change`);
  }
}

/** A question at its path. */
type Placed = { at: string; question: Question };

const placed = (path: string, questions: Question[]): Placed[] =>
  questions.map((question, index) => ({ at: `${path}.${index}`, question }));

/**
 * The questions `before` and `after`, each at its path (after the fix): the same ids in the same order, each only
 * resolved with an answer when it was open; `path` names a list that differs.
 */
function comparePlaced(path: string, before: Placed[], after: Placed[], issues: Issues): void {
  const ids = (questions: Placed[]) => questions.map(({ question }) => question.id);
  if (!isDeepStrictEqual(ids(before), ids(after))) {
    issues.push(`${path}: a fix may not add, drop or reorder questions`);
    return;
  }
  before.forEach(({ question: old }, index) => {
    const { at, question } = after[index]!;
    sameFields(at, old, question, ["blocking", "where", "text", "proposal"], issues);
    if (old.status === "open" && question.status === "resolved") {
      if (!question.answer?.trim()) issues.push(`${at}.answer: a question the fix resolves needs its answer`);
    } else {
      sameFields(at, old, question, ["status", "answer"], issues);
    }
  });
}

/** The questions at `path`: the same ids in the same order, each only resolved with an answer when it was open. */
const compareQuestions = (path: string, before: Question[], after: Question[], issues: Issues): void =>
  comparePlaced(path, placed(path, before), placed(path, after), issues);

/** A field the fix may change only on an item whose record it changed. */
function changedOnlyWithRecord(path: string, changed: boolean, what: string, issues: Issues): void {
  if (changed) issues.push(`${path}: changes, but the fix did not change ${what}`);
}

function compareEvents(before: EventsReport, after: EventsReport, changes: ContentChanges, issues: Issues): void {
  sameFields("", before, after, ["droppedAttachments"], issues);
  if (before.events.length !== after.events.length) {
    issues.push("events: a fix may not add or drop an event");
    return;
  }
  const touched = new Set(changes.kind === "events" ? changes.changed.map((record) => record.id) : []);
  before.events.forEach((old, index) => {
    const event = after.events[index]!;
    const at = `events.${index}`;
    sameFields(at, old, event, ["outcome", "title"], issues);
    const id = old.outcome.kind === "created" ? old.outcome.id : undefined;
    if (!(id !== undefined && touched.has(id))) {
      const what = id === undefined ? "a record of this refused event" : `the event ${id}`;
      changedOnlyWithRecord(`${at}.origin`, old.origin !== event.origin, what, issues);
    }
    compareQuestions(`${at}.questions`, old.questions, event.questions, issues);
  });
}

function compareWeeks(before: SheetReport, after: SheetReport, issues: Issues): void {
  if (before.weeks.length !== after.weeks.length) {
    issues.push("weeks: a fix may not add or drop a week");
    return;
  }
  before.weeks.forEach((old, index) => {
    const week = after.weeks[index]!;
    const at = `weeks.${index}`;
    sameFields(at, old, week, ["validFrom", "validTo", "outcome", "senderNote"], issues);
    compareQuestions(`${at}.questions`, old.questions, week.questions, issues);
  });
}

/**
 * A change report's entries may change, come and go, but their questions, in order across the entries, stay (a fix may
 * resolve one), and so do the refusals and the ignored attachments.
 */
function compareChanges(before: ChangeReport, after: ChangeReport, issues: Issues): void {
  sameFields("", before, after, ["refused", "ignoredAttachments"], issues);
  const entryQuestions = (report: ChangeReport) =>
    report.changes.flatMap((entry, index) => placed(`changes.${index}.questions`, entry.questions));
  comparePlaced("changes", entryQuestions(before), entryQuestions(after), issues);
}

/**
 * The differences between the PR's report `before` and the fix's corrected report `after` that the fix may not make,
 * given `changes`, what the fix changed in the content (against the PR's head).
 */
export function fixReportIssues(before: Report, after: Report, changes: ContentChanges): string[] {
  const issues: Issues = [];
  compareQuestions("questions", before.questions, after.questions, issues);
  if (before.kind === "events" && after.kind === "events") compareEvents(before, after, changes, issues);
  if (before.kind === "sheet" && after.kind === "sheet") compareWeeks(before, after, issues);
  if (before.kind === "change" && after.kind === "change") compareChanges(before, after, issues);
  return issues;
}

/** The PR's report the fix started from; one that cannot be read cannot be continued. */
function readOriginal(report: Report, file: string): Report {
  try {
    return parseReport(report.kind, JSON.parse(readFileSync(file, "utf8")));
  } catch {
    throw new Error(RESEND);
  }
}

/**
 * Checks the fix's corrected `report` against the PR's report in `original`, with what the working tree in `cwd`
 * changed in the content against HEAD (the PR's head); throws a ReportError listing each difference it may not make.
 */
export function checkFixReport(cwd: string, report: Report, original: string): void {
  const issues = fixReportIssues(readOriginal(report, original), report, contentChanges(cwd, report.kind, "HEAD"));
  if (issues.length) throw new ReportError(issues);
}

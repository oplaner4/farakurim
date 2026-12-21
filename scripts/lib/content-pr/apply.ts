// Applies a content PR run's change: checks a comment fix's outcome against the patch, applies the patch (only the
// kind's content files), checks the final report's facts against the whole PR, writes the final report (and a fix's
// checked reply) and names the commit messages, each falling back to a default commitlint accepts (the agent's fix
// message must also be one `fix(content): ` line, as `check` asks).

import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { Kind } from "../content-release/plan";
import { git } from "../git";
import {
  changesProblem,
  commitMessage,
  contentChanges,
  fixCommitMessage,
  mergeBase,
  type ContentChanges,
} from "./changes";
import { checkFixReport } from "./fix-report";
import { fixMessageIssues, type MessageCheck } from "./commit-messages";
import { applyContentPatch, hasChange } from "./patch";
import { isDraft } from "./report";
import { ReportError, type Report } from "./report-schema";
import { readFix, readReport, type ReportInput } from "./report-files";

/** The commit messages when neither the change nor the agent gives one commitlint accepts. */
const DEFAULT_MESSAGES = {
  sheet: "feat(content): update the service sheets",
  events: "feat(content): add events",
  change: "fix(content): update the site's texts",
} as const satisfies Record<Kind, string>;
const DEFAULT_FIX_MESSAGE = "fix(content): apply a comment correction";

/** What to apply: the report's input, the ref whose merge base the facts are checked against, the output folder. */
export type ApplyInput = ReportInput & { base: string; out: string; patch: string };

/** What `applyReport` decided: whether the patch changed anything, a draft PR, its commit message, a fix's message. */
export type ApplyResult = { changed: boolean; draft: boolean; message: string; fix?: string };

/** Where `applyReport` works and reports: the checkout, the printed result, the warnings and commitlint. */
export type ApplyIo = {
  cwd: string;
  print: (line: string) => void;
  warn: (line: string) => void;
  lint: MessageCheck;
};

/** A message to try and the check it must pass. */
type Candidate = { message: string | undefined; check: MessageCheck };

/**
 * The first of `candidates` its check accepts, else `fallback`; warns for each one given and refused (with the
 * reasons), and the default.
 */
async function acceptedMessage(io: ApplyIo, what: string, candidates: Candidate[], fallback: string): Promise<string> {
  for (const { message, check } of candidates) {
    if (message === undefined) continue;
    const issues = await check(message);
    if (!issues.length) return message;
    io.warn(`::warning::The ${what} message "${message}" is refused: ${issues.join("; ")}.`);
  }
  io.warn(`::warning::No valid ${what} message: using the default "${fallback}".`);
  return fallback;
}

/**
 * Checks a fix's report against the original one (with `original`) and the final report against the whole PR's
 * `changes`; throws on the first that fails.
 */
function checkFinalReport(input: ApplyInput, cwd: string, final: Report, changes: ContentChanges, changed: boolean) {
  if (input.original !== undefined) {
    try {
      checkFixReport(cwd, final, input.original);
    } catch (error) {
      if (!(error instanceof ReportError)) throw error;
      throw new Error(`The fix changes the report where it may not: not applied.\n${error.message}`);
    }
  }
  const problem = changesProblem(final, changes, changed);
  if (problem) throw new Error(problem);
}

/**
 * The fix's commit message: the agent's when it passes what `check` asks of it, else the one named from what the fix
 * changed when commitlint accepts it, else the default.
 */
function acceptedFixMessage(io: ApplyIo, agents: string, fixChanges: ContentChanges): Promise<string> {
  const candidates: Candidate[] = [
    { message: agents, check: (message) => fixMessageIssues(message, io.lint) },
    { message: fixCommitMessage(fixChanges), check: io.lint },
  ];
  return acceptedMessage(io, "fix", candidates, DEFAULT_FIX_MESSAGE);
}

/**
 * Applies the patch after checking a fix result's outcome against it, checks a fix's report against the original one
 * and the final report against the whole PR (undoing the patch on a mismatch, or when it changes something and the report publishes nothing), writes
 * `<out>/report.json` (and a fix result's reply to `<out>/reply.md`), prints `{ changed, draft, message, fix? }` and
 * returns it.
 */
export async function applyReport(input: ApplyInput, io: ApplyIo): Promise<ApplyResult> {
  const { kind, patch } = input;
  const toReport = readReport(input);
  const fix = readFix(input.fix);
  const changed = hasChange(patch);
  if (fix && (fix.outcome === "changed") !== changed) {
    const what = changed ? "the patch changes the content" : "the patch changes nothing";
    throw new Error(`The fix result says ${fix.outcome}, but ${what}: not applied.`);
  }
  let fixChanges: ContentChanges | undefined;
  if (changed) {
    applyContentPatch(io.cwd, kind, patch);
    // What the fix alone changed: the working tree against the PR's head.
    if (fix) fixChanges = contentChanges(io.cwd, kind, "HEAD");
  }
  const changes = contentChanges(io.cwd, kind, mergeBase(io.cwd, input.base));
  let final: Report;
  try {
    // A mail run's report is completed with what the patch changed, so only once it is applied.
    final = toReport(io.cwd);
    checkFinalReport(input, io.cwd, final, changes, changed);
  } catch (error) {
    if (changed) git(io.cwd, "apply", "--reverse", patch);
    throw error;
  }
  mkdirSync(input.out, { recursive: true });
  writeFileSync(join(input.out, "report.json"), `${JSON.stringify(final, null, 2)}\n`);
  // The reply as the schema checked it (no reply's marker): the only text of the agent's that is posted.
  if (fix) writeFileSync(join(input.out, "reply.md"), `${fix.reply.trimEnd()}\n`);
  // Nothing to commit and no PR to title: the default, without a warning.
  const message =
    changed || fix
      ? await acceptedMessage(
          io,
          "commit",
          [{ message: commitMessage(final, changes), check: io.lint }],
          DEFAULT_MESSAGES[kind],
        )
      : DEFAULT_MESSAGES[kind];
  const fixMessage = fix && fixChanges ? await acceptedFixMessage(io, fix.fixMessage, fixChanges) : undefined;
  const result: ApplyResult = { changed, draft: isDraft(final), message, ...(fixMessage && { fix: fixMessage }) };
  io.print(JSON.stringify(result));
  return result;
}

// Reads a content-pr command line and runs it: the branch a content mail run commits to, and the checks between the
// agent's run and the commit of a content PR, on a fresh checkout in the working directory, all of them on the JSON
// report the agent writes.

import { existsSync, readFileSync } from "node:fs";
import { pragueDate } from "@/lib/shared/prague";
import { parseCommandLine, readJsonRecord, requiredEnv, type Env } from "../command";
import { KINDS, type Kind } from "../content-release/plan";
import { gitHubReader, type GitHubReader } from "../content-release/sources";
import { appendStepOutputs } from "../step-outputs";
import { applyReport, type ApplyInput, type ApplyIo } from "./apply";
import { pullBody } from "./body";
import { branchOutputs, chooseBranch } from "./branch";
import { changeProblem, contentChanges, mergeBase } from "./changes";
import { commitlintIssues, fixMessageIssues } from "./commit-messages";
import { commentFromEnv, commentWriter, isStaged, type CommentWriter } from "./newer-week";
import { checkoutEventTitle, publishedContent } from "./published";
import { renderReport } from "./render";
import { checkFixReport } from "./fix-report";
import { readFix, readReport, summaryReport, type ReportInput } from "./report-files";
import { parseReport, ReportError, type Report } from "./report-schema";
import { storedReportOf } from "./stored";
import { runStateFromEnv, summarize } from "./summary";

const USAGE = `Usage: pnpm content-pr check --kind <sheet|events|change>
                             [--run [--previous <report.json> | --known <known.json> --corrections <words.json>]]
                             [--fix <fix.json> --original <report.json>] [--base <ref>] <report.json>
       pnpm content-pr stored --pr <n>
       pnpm content-pr branch --kind <sheet|events|change> [--date <date>] --outputs <file>
       pnpm content-pr apply --kind <sheet|events|change> --base <ref> --out <dir> [--outputs <file>]
                             [--run [--previous <report.json> | --known <known.json> --corrections <words.json>]]
                             [--fix <fix.json> --original <report.json>] <report.json> <content.patch>
       pnpm content-pr body --kind <sheet|events|change> --base <ref> --run-url <url> [--calendar <file>] [--fix] <report.json>
       pnpm content-pr summary --kind <sheet|events|change> <report.json>
       pnpm content-pr newer-week`;

export type Command =
  | ({ action: "check"; base?: string } & ReportInput)
  | { action: "stored"; pr: number }
  | { action: "branch"; kind: Kind; date: string; outputs: string }
  | ({ action: "apply"; outputs?: string } & ApplyInput)
  | { action: "body"; kind: Kind; base: string; report: string; runUrl: string; calendar?: string; fix: boolean }
  | { action: "summary"; kind: Kind; report: string }
  | { action: "newer-week" };

const REPORT_OPTIONS = {
  kind: { type: "string" },
  run: { type: "boolean" },
  previous: { type: "string" },
  known: { type: "string" },
  corrections: { type: "string" },
  fix: { type: "string" },
  original: { type: "string" },
} as const;

/** What is wrong with the options of a report `input`, if anything: each run option belongs to one kind of run. */
function reportOptionsProblem(
  { kind, run }: Pick<ReportInput, "kind" | "run">,
  values: { previous?: string; known?: string; corrections?: string; fix?: string; original?: string },
): string | undefined {
  if (values.previous !== undefined && !(run && kind === "sheet")) return "--previous takes --run and --kind sheet";
  const eventsRun = run && kind === "events";
  for (const option of ["known", "corrections"] as const) {
    if (eventsRun && values[option] === undefined) return `--run with --kind events needs --${option}`;
    if (!eventsRun && values[option] !== undefined) return `--${option} takes --run and --kind events`;
  }
  if (values.fix !== undefined && run) return "--fix does not take --run";
  if ((values.fix === undefined) !== (values.original === undefined)) return "--fix and --original go together";
  return undefined;
}

/**
 * What is wrong with `check`'s --base, if anything: it names where a change report's files are checked from, so it
 * takes a change run or fix, and a change fix needs it (its PR's change starts at the merge base, not at HEAD).
 */
function checkBaseProblem({ kind, run, fix }: ReportInput, base: string | undefined): string | undefined {
  if (base !== undefined && kind !== "change") return "--base takes --kind change";
  if (base !== undefined && !run && fix === undefined) return "--base takes --run or --fix";
  if (kind === "change" && fix !== undefined && base === undefined) return "--fix with --kind change needs --base";
  return undefined;
}

export function parseCommand(args: string[]): Command {
  const [action, ...rest] = args;
  const takes = (files: string[], ...names: string[]) => {
    if (files.length !== names.length) throw new Error(`${action} takes ${names.join(" and ")}\n${USAGE}`);
  };
  const kind = (value: string | undefined): Kind => {
    if (value === undefined) throw new Error(`${action} needs --kind\n${USAGE}`);
    if (!Object.hasOwn(KINDS, value)) throw new Error(`--kind is not ${Object.keys(KINDS).join(" or ")}\n${USAGE}`);
    return value as Kind;
  };
  const needs = (value: string | undefined, option: string): string => {
    if (!value) throw new Error(`${action} needs --${option}\n${USAGE}`);
    return value;
  };
  const reportInput = (
    values: {
      kind?: string;
      run?: boolean;
      previous?: string;
      known?: string;
      corrections?: string;
      fix?: string;
      original?: string;
    },
    report: string,
  ): ReportInput => {
    const input: ReportInput = { kind: kind(values.kind), report, run: values.run ?? false };
    const problem = reportOptionsProblem(input, values);
    if (problem) throw new Error(`${problem}\n${USAGE}`);
    return {
      ...input,
      ...(values.previous !== undefined && { previous: values.previous }),
      ...(values.known !== undefined && { known: values.known }),
      ...(values.corrections !== undefined && { corrections: values.corrections }),
      ...(values.fix !== undefined && { fix: values.fix, original: values.original }),
    };
  };
  switch (action) {
    case "check": {
      const options = { ...REPORT_OPTIONS, base: { type: "string" } } as const;
      const { values, positionals } = parseCommandLine(rest, options, USAGE);
      takes(positionals, "the report");
      const input = reportInput(values, positionals[0]);
      const problem = checkBaseProblem(input, values.base);
      if (problem) throw new Error(`${problem}\n${USAGE}`);
      return { action, ...input, ...(values.base !== undefined && { base: needs(values.base, "base") }) };
    }
    case "newer-week": {
      const { positionals } = parseCommandLine(rest, {}, USAGE);
      takes(positionals);
      return { action };
    }
    case "stored": {
      const { values, positionals } = parseCommandLine(rest, { pr: { type: "string" } }, USAGE);
      takes(positionals);
      const pr = needs(values.pr, "pr");
      if (!/^[1-9]\d*$/.test(pr)) throw new Error(`--pr is not a PR number\n${USAGE}`);
      return { action, pr: Number(pr) };
    }
    case "branch": {
      const options = { kind: { type: "string" }, date: { type: "string" }, outputs: { type: "string" } } as const;
      const { values, positionals } = parseCommandLine(rest, options, USAGE);
      takes(positionals);
      return { action, kind: kind(values.kind), date: values.date ?? "", outputs: needs(values.outputs, "outputs") };
    }
    case "apply": {
      const options = {
        ...REPORT_OPTIONS,
        base: { type: "string" },
        out: { type: "string" },
        outputs: { type: "string" },
      } as const;
      const { values, positionals } = parseCommandLine(rest, options, USAGE);
      const input = reportInput(values, positionals[0]);
      takes(positionals, "the report", "the patch");
      const base = needs(values.base, "base");
      const out = needs(values.out, "out");
      const outputs = values.outputs === undefined ? {} : { outputs: needs(values.outputs, "outputs") };
      return { action, base, out, ...outputs, ...input, patch: positionals[1] };
    }
    case "body": {
      const options = {
        kind: { type: "string" },
        base: { type: "string" },
        "run-url": { type: "string" },
        calendar: { type: "string" },
        fix: { type: "boolean" },
      } as const;
      const { values, positionals } = parseCommandLine(rest, options, USAGE);
      takes(positionals, "the report");
      const base = needs(values.base, "base");
      const runUrl = needs(values["run-url"], "run-url");
      const calendar = values.calendar ? { calendar: values.calendar } : {};
      const report = positionals[0];
      return { action, kind: kind(values.kind), base, report, runUrl, ...calendar, fix: values.fix ?? false };
    }
    case "summary": {
      const { values, positionals } = parseCommandLine(rest, { kind: { type: "string" } }, USAGE);
      takes(positionals, "the report");
      return { action, kind: kind(values.kind), report: positionals[0] };
    }
    default:
      throw new Error(USAGE);
  }
}

/** A sheet run's report input with its stage runs' result file, STAGE_RESULT in `env`. */
function withStageResult<T extends ReportInput>(input: T, env: Env): T {
  const file = env.STAGE_RESULT;
  return input.run && input.kind === "sheet" && file ? { ...input, stageResult: file } : input;
}

type Io = ApplyIo & {
  env: Env;
  /** Fails the command after its output, with an error annotation. */
  fail: (message: string) => void;
  /** The GitHub API of the repository the workflow runs for. */
  github: () => GitHubReader;
  /** The PR comments of the repository the workflow runs for. */
  comments: () => CommentWriter;
  /** Today's date in Prague. */
  today: () => string;
};

const defaultIo: Io = {
  cwd: process.cwd(),
  env: process.env,
  print: (line) => console.log(line),
  warn: (line) => console.error(line),
  lint: commitlintIssues,
  fail: (message) => {
    console.error(`::error::${message}`);
    process.exitCode = 1;
  },
  github: () => gitHubReader(requiredEnv("GITHUB_REPOSITORY"), requiredEnv("GH_TOKEN")),
  comments: () => commentWriter(requiredEnv("GITHUB_REPOSITORY"), requiredEnv("GH_TOKEN")),
  today: () => pragueDate(new Date()),
};

/** Chooses the branch of a mail run, writes it to the step outputs file and prints it. */
async function branch({ kind, date, outputs }: Extract<Command, { action: "branch" }>, io: Io): Promise<void> {
  const choice = await chooseBranch(kind, { cwd: io.cwd, date, today: io.today(), github: io.github });
  appendStepOutputs(outputs, branchOutputs(choice));
  io.print(choice.pr === undefined ? `${choice.branch} (new)` : `${choice.branch} (PR #${choice.pr})`);
}

/**
 * The issue of a change run's or fix's report whose files are not the files the whole change touches (as `apply`
 * judges it: the working tree against the merge base of HEAD and `base`, HEAD by default), none for another report.
 */
function changeFilesIssues(command: Extract<Command, { action: "check" }>, report: Report, cwd: string): string[] {
  if (report.kind !== "change" || (!command.run && command.fix === undefined)) return [];
  const changes = contentChanges(cwd, "change", mergeBase(cwd, command.base ?? "HEAD"));
  const problem = changeProblem(report, changes);
  return problem ? [`changes: ${problem}`] : [];
}

/**
 * Reads the report as `apply` does and says it is valid; with a fix result, checks the report against the original
 * one and the agent's fix message (`fixMessageIssues`), so the agent corrects a refused message in its own run; a
 * change run's or fix's report files are checked against the whole change, as `apply` checks them.
 */
async function check(command: Extract<Command, { action: "check" }>, io: Io): Promise<void> {
  const report = readReport(withStageResult(command, io.env))(io.cwd);
  const fix = readFix(command.fix);
  if (command.original !== undefined) checkFixReport(io.cwd, report, command.original);
  const issues = changeFilesIssues(command, report, io.cwd);
  if (fix) issues.push(...(await fixMessageIssues(fix.fixMessage, io.lint)).map((issue) => `fixMessage: ${issue}`));
  if (issues.length) throw new ReportError(issues);
  io.print("The report is valid.");
}

/** Applies a run's change and, with `outputs`, writes its result to that step outputs file (`fix` "" without one). */
async function apply({ outputs, ...input }: Extract<Command, { action: "apply" }>, io: Io): Promise<void> {
  const { changed, draft, message, fix = "" } = await applyReport(withStageResult(input, io.env), io);
  if (outputs) appendStepOutputs(outputs, { changed: String(changed), draft: String(draft), message, fix });
}

/** Prints the PR body rendered from a final report and what the checkout publishes against its merge base with `base`. */
function body(command: Extract<Command, { action: "body" }>, io: Io): void {
  const published = publishedContent(io.cwd, mergeBase(io.cwd, command.base));
  const report = renderReport(parseReport(command.kind, readJsonRecord(command.report)), published);
  const calendar =
    command.calendar && existsSync(command.calendar) ? readFileSync(command.calendar, "utf8") : undefined;
  const { kind, runUrl, fix } = command;
  io.print(pullBody({ kind, report, runUrl, calendar, fix }).trimEnd());
}

/**
 * Runs the command. `check` reads the report as `apply` does (with `fix`, checked against the original report and the
 * working tree's change against HEAD, and the fix message checked; a change run's or fix's files against the whole
 * change from the merge base with `base`) and says it is valid. `stored` prints the PR's newest
 * stored report artifact as `<runId> <name>` (nothing without one). `branch` chooses the branch of a mail run
 * (`chooseBranch`), writes it to the step outputs file `outputs` and prints it. `apply` reads the report (a sheet run's merged
 * into the previous one), checks a fix result's outcome against the patch, applies the patch (only content files of
 * the kind), checks the report's facts against the whole PR (`changesProblem` against the merge base with `base`,
 * undoing the patch on a mismatch), writes the final report to `<out>/report.json` (with `fix`, the checked reply to
 * `<out>/reply.md`), prints
 * `{ changed, draft, message, fix? }` as JSON and, with `outputs`, writes them to that step outputs file (`fix` ""
 * without one). `body` prints the PR body rendered from a final report (of a comment fix
 * with `fix`) and what the content in the working directory publishes against its merge base with `base`; `summary` prints the job summary from the step results in the environment (`runStateFromEnv`) and the
 * report, and fails when the maintainer must act without a PR. `newer-week` comments on the PR of PR_URL the DOCX's
 * newest week a sheet mail run left out (`newerWeekFromEnv`), unless the PR has that comment already.
 */
export async function execute(command: Command, io: Io = defaultIo): Promise<void> {
  switch (command.action) {
    case "check":
      return check(command, io);
    case "stored": {
      const stored = await storedReportOf(command.pr, io.github());
      if (stored) io.print(`${stored.runId} ${stored.name}`);
      return;
    }
    case "branch":
      return branch(command, io);
    case "apply":
      return apply(command, io);
    case "body":
      return body(command, io);
    case "summary": {
      const report = summaryReport(command.kind, command.report, io.env.STAGE_RESULT || undefined);
      const state = runStateFromEnv(io.env);
      const staged = state.newerWeek && isStaged(io.cwd, state.newerWeek.skipped);
      const eventTitle = checkoutEventTitle(io.cwd);
      const { lines, error } = summarize(command.kind, { ...state, newerWeekStaged: Boolean(staged) }, report, {
        eventTitle,
      });
      io.print(lines.join("\n"));
      if (error) io.fail(error);
      return;
    }
    case "newer-week":
      io.print(await commentFromEnv(io.comments(), io.env, io.cwd));
  }
}

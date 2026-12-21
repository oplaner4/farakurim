import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import type { Artifact, GitHubReader } from "../content-release/sources";
import { freshTempDir, testGit } from "../test-helpers/files";
import {
  changeEntry,
  changeReport,
  fixResult,
  reportQuestion,
  reportWeek,
  sheetList,
  sheetRepo,
  sheetReport,
  sheetRunReport,
  stageResultOf,
} from "../test-helpers/reports";
import { execute, parseCommand, type Command } from "./command";

describe("parseCommand", () => {
  it("parses each action", () => {
    expect(parseCommand(["check", "--kind", "events", "r.json"])).toEqual({
      action: "check",
      kind: "events",
      report: "r.json",
      run: false,
    });
    const events = ["check", "--kind", "events", "--run", "--known", "k.json", "--corrections", "c.json", "r.json"];
    expect(parseCommand(events)).toEqual({
      action: "check",
      kind: "events",
      report: "r.json",
      run: true,
      known: "k.json",
      corrections: "c.json",
    });
    expect(parseCommand(["check", "--kind", "sheet", "--run", "--previous", "p.json", "r.json"])).toEqual({
      action: "check",
      kind: "sheet",
      report: "r.json",
      run: true,
      previous: "p.json",
    });
    expect(parseCommand(["check", "--kind", "sheet", "--fix", "f.json", "--original", "o.json", "r.json"])).toEqual({
      action: "check",
      kind: "sheet",
      report: "r.json",
      run: false,
      fix: "f.json",
      original: "o.json",
    });
    const changeFix = ["--fix", "f.json", "--original", "o.json", "--base", "origin/main", "r.json"];
    expect(parseCommand(["check", "--kind", "change", ...changeFix])).toEqual({
      action: "check",
      kind: "change",
      report: "r.json",
      run: false,
      fix: "f.json",
      original: "o.json",
      base: "origin/main",
    });
    expect(parseCommand(["stored", "--pr", "12"])).toEqual({ action: "stored", pr: 12 });
    expect(parseCommand(["newer-week"])).toEqual({ action: "newer-week" });
    expect(
      parseCommand(["apply", "--kind", "sheet", "--base", "origin/main", "--out", "o", "--run", "r.json", "c.patch"]),
    ).toEqual({
      action: "apply",
      kind: "sheet",
      base: "origin/main",
      out: "o",
      report: "r.json",
      patch: "c.patch",
      run: true,
    });
    const body = ["body", "--kind", "events", "--base", "origin/main", "--run-url", "u", "--calendar", "cal.txt"];
    expect(parseCommand([...body, "r.json"])).toEqual({
      action: "body",
      kind: "events",
      base: "origin/main",
      report: "r.json",
      runUrl: "u",
      calendar: "cal.txt",
      fix: false,
    });
    expect(parseCommand(["body", "--kind", "sheet", "--base", "b", "--fix", "--run-url", "u", "r.json"])).toMatchObject(
      {
        fix: true,
      },
    );
    const apply = [
      "apply",
      "--kind",
      "events",
      "--base",
      "b",
      "--out",
      "o",
      "--outputs",
      "gh.out",
      "r.json",
      "c.patch",
    ];
    expect(parseCommand(apply)).toMatchObject({ action: "apply", outputs: "gh.out" });
    expect(parseCommand(["branch", "--kind", "sheet", "--date", "2026-11-20", "--outputs", "gh.out"])).toEqual({
      action: "branch",
      kind: "sheet",
      date: "2026-11-20",
      outputs: "gh.out",
    });
    expect(parseCommand(["branch", "--kind", "events", "--outputs", "gh.out"])).toMatchObject({ date: "" });
    expect(parseCommand(["summary", "--kind", "sheet", "r.json"])).toEqual({
      action: "summary",
      kind: "sheet",
      report: "r.json",
    });
  });

  it("refuses wrong arguments", () => {
    expect(() => parseCommand(["apply", "--base", "b", "--out", "o", "r.json", "c.patch"])).toThrow(
      "apply needs --kind",
    );
    expect(() => parseCommand(["check", "--kind", "albums", "r.json"])).toThrow("--kind is not sheet or events");
    expect(() => parseCommand(["apply", "--kind", "sheet", "--base", "b", "--out", "o", "r.json"])).toThrow(
      "apply takes the report and the patch",
    );
    expect(() => parseCommand(["apply", "--kind", "sheet", "--out", "o", "r.json", "c.patch"])).toThrow(
      "apply needs --base",
    );
    expect(() => parseCommand(["apply", "--kind", "sheet", "--base", "b", "r.json", "c.patch"])).toThrow(
      "apply needs --out",
    );
    expect(() => parseCommand(["check", "--kind", "events", "--run", "--previous", "p.json", "r.json"])).toThrow(
      "--previous takes --run and --kind sheet",
    );
    expect(() => parseCommand(["check", "--kind", "events", "--run", "r.json"])).toThrow(
      "--run with --kind events needs --known",
    );
    expect(() => parseCommand(["check", "--kind", "events", "--run", "--known", "k.json", "r.json"])).toThrow(
      "--run with --kind events needs --corrections",
    );
    for (const args of [
      ["--kind", "events"],
      ["--kind", "sheet", "--run"],
    ]) {
      expect(() => parseCommand(["check", ...args, "--known", "k.json", "r.json"])).toThrow(
        "--known takes --run and --kind events",
      );
    }
    expect(() => parseCommand(["check", "--kind", "sheet", "--previous", "p.json", "r.json"])).toThrow(
      "--previous takes --run and --kind sheet",
    );
    expect(() => parseCommand(["check", "--kind", "sheet", "--run", "--fix", "f.json", "r.json"])).toThrow(
      "--fix does not take --run",
    );
    expect(() => parseCommand(["check", "--kind", "sheet", "--fix", "f.json", "r.json"])).toThrow(
      "--fix and --original go together",
    );
    expect(() => parseCommand(["check", "--kind", "sheet", "--base", "main", "r.json"])).toThrow(
      "--base takes --kind change",
    );
    expect(() => parseCommand(["check", "--kind", "change", "--base", "main", "r.json"])).toThrow(
      "--base takes --run or --fix",
    );
    expect(() =>
      parseCommand(["check", "--kind", "change", "--fix", "f.json", "--original", "o.json", "r.json"]),
    ).toThrow("--fix with --kind change needs --base");
    expect(() => parseCommand(["check", "--kind", "sheet", "--original", "o.json", "r.json"])).toThrow(
      "--fix and --original go together",
    );
    expect(() => parseCommand(["stored"])).toThrow("stored needs --pr");
    expect(() => parseCommand(["stored", "--pr", "x"])).toThrow("--pr is not a PR number");
    expect(() => parseCommand(["newer-week", "--pr", "7"])).toThrow("Unknown option '--pr'");
    expect(() => parseCommand(["branch", "--kind", "sheet"])).toThrow("branch needs --outputs");
    expect(() => parseCommand(["branch", "--outputs", "o"])).toThrow("branch needs --kind");
    expect(() => parseCommand(["branch", "--kind", "sheet", "--outputs", "o", "x"])).toThrow("branch takes");
    expect(() =>
      parseCommand(["apply", "--kind", "sheet", "--base", "b", "--out", "o", "--outputs", "", "r.json", "c.patch"]),
    ).toThrow("apply needs --outputs");
    expect(() => parseCommand(["body", "--kind", "sheet", "--run-url", "u", "r.json"])).toThrow("body needs --base");
    expect(() => parseCommand(["body", "--kind", "sheet", "--base", "b", "r.json"])).toThrow("body needs --run-url");
    expect(() => parseCommand(["summary", "--kind", "sheet", "--run", "r.json"])).toThrow("Usage:");
    expect(() => parseCommand(["patch", "--kind", "sheet", "c.patch"])).toThrow("Usage:");
  });
});

const WEEK_19 = reportWeek("2026-10-19", "2026-10-25", { kind: "created" });

// The actions' own logic is tested beside its module (apply.test.ts, report-files.test.ts, render.test.ts,
// summary.test.ts, stored.test.ts); these check that each action is wired to it.
describe("execute", () => {
  const dir = freshTempDir("content-pr");
  const repo = () => join(dir(), "repo");

  /** The comments posted through `run`'s writer. */
  const posted: string[] = [];

  function run(command: Command, { env = {}, github }: { env?: Record<string, string>; github?: GitHubReader } = {}) {
    const lines: string[] = [];
    const errors: string[] = [];
    const io = {
      cwd: repo(),
      env,
      print: (l: string) => lines.push(l),
      warn: () => {},
      lint: async (message: string) => (message.endsWith(".") ? ["subject-full-stop: no full stop"] : []),
      fail: (m: string) => errors.push(m),
      github: () => {
        if (!github) throw new Error("no GitHub in this test");
        return github;
      },
      comments: () => ({
        bodies: async () => [...posted],
        post: async (_pr: number, body: string) => {
          posted.push(body);
        },
      }),
      today: () => "2026-11-21",
    };
    return execute(command, io).then(() => ({ out: lines, errors }));
  }

  const json = (file: string, value: unknown) => {
    writeFileSync(join(dir(), file), JSON.stringify(value));
    return join(dir(), file);
  };

  it("checks a run's report with the change in the working tree, and says it is valid or fails with its issue", async () => {
    sheetRepo(repo(), sheetList(), sheetList(WEEK_19));
    const good = json("run.json", sheetRunReport(WEEK_19));
    const check = { action: "check", kind: "sheet", run: true } as const;
    const env = { STAGE_RESULT: json("stage-result.json", stageResultOf(WEEK_19)) };
    expect((await run({ ...check, report: good }, { env })).out).toEqual(["The report is valid."]);
    const broken = json("broken.json", { ...sheetRunReport(WEEK_19), kind: "sheet" });
    await expect(run({ ...check, report: broken }, { env })).rejects.toThrow("kind: set by the script: leave it out");
    await expect(run({ ...check, report: good })).rejects.toThrow("STAGE_RESULT is not set");
  });

  it("checks a fix's report against the original one", async () => {
    mkdirSync(repo(), { recursive: true });
    writeFileSync(join(repo(), "README.md"), "x");
    testGit(repo(), "init", "-q", "-b", "main");
    testGit(repo(), "add", "-A");
    testGit(repo(), "commit", "-q", "-m", "main");
    const asking = reportWeek("2026-10-19", "2026-10-25", { kind: "created" }, [reportQuestion("q1", true)]);
    const original = json("original.json", sheetReport([asking]));
    const fix = json("fix.json", fixResult("unchanged"));
    const check = { action: "check", kind: "sheet", run: false, fix, original } as const;
    expect((await run({ ...check, report: original })).out).toEqual(["The report is valid."]);
    const quieted = reportWeek("2026-10-19", "2026-10-25", { kind: "created" }, [reportQuestion("q1", false)]);
    const report = json("report.json", sheetReport([quieted]));
    await expect(run({ ...check, report })).rejects.toThrow("weeks.0.questions.0.blocking: may not change");
    // The agent's fix message must be one fix(content) line the check accepts, so the agent corrects it in its run.
    const refused = json("refused-fix.json", fixResult("unchanged", "Fixed the mass.\n\nThe body."));
    await expect(run({ ...check, fix: refused, report: original })).rejects.toThrow(
      [
        'fixMessage: must start with "fix(content): "',
        "fixMessage: must be one line",
        "fixMessage: subject-full-stop: no full stop",
      ].join("\n"),
    );
  });

  /** A repo whose main holds src/content/camp.json and web-links.json. */
  function changeRepo() {
    const content = join(repo(), "src/content");
    mkdirSync(content, { recursive: true });
    writeFileSync(join(content, "camp.json"), '{"a":1}\n');
    writeFileSync(join(content, "web-links.json"), "[]\n");
    testGit(repo(), "init", "-q", "-b", "main");
    testGit(repo(), "add", "-A");
    testGit(repo(), "commit", "-q", "-m", "main");
    return content;
  }

  it("checks a change run's report files against the working tree's change, new files included", async () => {
    const content = changeRepo();
    writeFileSync(join(content, "camp.json"), '{"a":2}\n');
    const check = { action: "check", kind: "change", run: true } as const;
    const agent = (...files: string[]) => {
      const { kind: _, ...report } = changeReport(files.map((file) => changeEntry(file, "Termín")));
      return json("agent.json", report);
    };
    expect((await run({ ...check, report: agent("camp.json") })).out).toEqual(["The report is valid."]);
    await expect(run({ ...check, report: agent() })).rejects.toThrow(
      "changes: the change touches camp.json, which the report does not give",
    );
    await expect(run({ ...check, report: agent("camp.json", "web-links.json") })).rejects.toThrow(
      "changes: the report gives a change in web-links.json, which the change does not touch",
    );
    writeFileSync(join(content, "new.json"), "{}\n");
    await expect(run({ ...check, report: agent("camp.json") })).rejects.toThrow(
      "changes: the change touches new.json, which the report does not give",
    );
    // A stored report is checked by its schema alone.
    const stored = json("stored.json", changeReport([]));
    expect((await run({ action: "check", kind: "change", run: false, report: stored })).out).toEqual([
      "The report is valid.",
    ]);
  });

  it("checks a change fix's report files against the whole PR's change from its merge base", async () => {
    const content = changeRepo();
    testGit(repo(), "checkout", "-q", "-b", "content-change/2026-12-20");
    writeFileSync(join(content, "camp.json"), '{"a":2}\n');
    testGit(repo(), "commit", "-q", "-am", "pr");
    writeFileSync(join(content, "web-links.json"), '["x"]\n');
    const original = json("original.json", changeReport([changeEntry("camp.json", "Termín")]));
    const fix = json("fix.json", fixResult("changed"));
    const check = { action: "check", kind: "change", run: false, fix, original, base: "main" } as const;
    const both = json(
      "both.json",
      changeReport([changeEntry("camp.json", "Termín"), changeEntry("web-links.json", "Odkaz")]),
    );
    expect((await run({ ...check, report: both })).out).toEqual(["The report is valid."]);
    await expect(run({ ...check, report: original })).rejects.toThrow(
      "changes: the change touches web-links.json, which the report does not give",
    );
  });

  it("applies a run, prints its result and writes it to the step outputs file", async () => {
    const file = sheetRepo(repo(), sheetList());
    writeFileSync(file, sheetList(WEEK_19));
    const patch = join(dir(), "content.patch");
    writeFileSync(patch, `${testGit(repo(), "diff", "--binary", "HEAD")}\n`);
    testGit(repo(), "checkout", "-q", "--", ".");
    const report = json("run.json", sheetRunReport(WEEK_19));
    const outputs = join(dir(), "github-output");
    const out = join(dir(), "out");
    const command = { action: "apply", kind: "sheet", base: "main", out, outputs, run: true, report, patch } as const;
    const env = { STAGE_RESULT: json("stage-result.json", stageResultOf(WEEK_19)) };
    const message = "feat(content): publish the service sheet for 19.–25. 10. 2026";
    expect(JSON.parse((await run(command, { env })).out[0])).toEqual({ changed: true, draft: false, message });
    expect(readFileSync(outputs, "utf8").replace(/ghadelimiter_[\w-]+/g, "EOF")).toBe(
      `changed<<EOF\ntrue\nEOF\ndraft<<EOF\nfalse\nEOF\nmessage<<EOF\n${message}\nEOF\nfix<<EOF\n\nEOF\n`,
    );
  });

  it("writes the chosen branch to the step outputs file and prints it", async () => {
    mkdirSync(repo(), { recursive: true });
    testGit(repo(), "init", "-q", "-b", "main");
    testGit(repo(), "commit", "-q", "--allow-empty", "-m", "main");
    const head = testGit(repo(), "rev-parse", "HEAD");
    const outputs = join(dir(), "github-output");
    const command = { action: "branch", kind: "events", date: "not a date", outputs } as const;
    expect((await run(command)).out).toEqual(["events/2026-11-21 (new)"]);
    const written = readFileSync(outputs, "utf8").replace(/ghadelimiter_[\w-]+/g, "EOF");
    expect(written).toBe(
      `branch<<EOF\nevents/2026-11-21\nEOF\nbase<<EOF\n${head}\nEOF\n` +
        "pr<<EOF\n\nEOF\nreport_run<<EOF\n\nEOF\nreport_name<<EOF\n\nEOF\n",
    );
  });

  it("renders the body from report.json and what the content publishes against the base", async () => {
    const file = sheetRepo(repo(), sheetList());
    const announcements = [{ category: "info", html: "<p>Sbírka je na <strong>misie</strong>.</p>" }];
    const sheet = { validFrom: WEEK_19.validFrom, validTo: WEEK_19.validTo, days: [], announcements };
    writeFileSync(file, `${JSON.stringify({ sheets: [sheet] })}\n`);
    const report = json("report.json", sheetReport([WEEK_19]));
    const body = { action: "body", kind: "sheet", base: "main", report, runUrl: "u" } as const;
    const { out: lines } = await run({ ...body, fix: false });
    expect(lines[0]).toMatch(
      /^## 19\.–25\. 10\. 2026\n\n### Announcements\n- \*\*info\*\*: Sbírka je na misie\.\n\n---\n/,
    );
    expect(lines[0]).toMatch(/this run: u$/);
    const fixed = (await run({ ...body, fix: true })).out[0];
    expect(fixed).toMatch(/last correction: u$/);
  });

  it("summarizes from the environment and the report, without failing on a missing one", async () => {
    const env = {
      FETCHED: "true",
      SUMMARY: '["2026-11-08 09:12: sheet (newest)"]',
      HANDLED: "/tmp/porad.docx",
      JOB_RESULT: "success",
      AGENT: "success",
      DOWNLOAD: "success",
      APPLY: "failure",
    };
    const refused = reportWeek("2026-10-19", "2026-10-25", { kind: "refused", reason: "overlaps" });
    const report = json("run.json", sheetRunReport(refused));
    const stageResult = json("stage-result.json", stageResultOf(refused));
    const summary = { action: "summary", kind: "sheet", report } as const;
    const { out: lines } = await run(summary, { env: { ...env, STAGE_RESULT: stageResult } });
    expect(lines[0]).toContain("Weeks not published:\n- 19.–25. 10. 2026: refused: overlaps");
    const missing = await run({ action: "summary", kind: "sheet", report: join(dir(), "none.json") }, { env });
    expect(missing.out[0]).toContain("The change or the report was not accepted (see the log)");
    expect(missing.errors).toEqual([]);
  });

  it("comments the newer week on the PR once, and needs its PR and its four dates", async () => {
    posted.length = 0;
    const env = {
      PR_URL: "https://github.com/o/r/pull/7",
      WEEK_FROM: "2026-11-08",
      WEEK_TO: "2026-11-15",
      SKIPPED_FROM: "2026-11-15",
      SKIPPED_TO: "2026-11-22",
    };
    const command = { action: "newer-week" } as const;
    expect((await run(command, { env })).out).toEqual(["Commented on 15.–22. 11. 2026 in PR #7."]);
    expect((await run(command, { env })).out).toEqual(["PR #7 already has the comment on 15.–22. 11. 2026."]);
    expect(posted).toHaveLength(1);
    await expect(run(command, { env: { ...env, SKIPPED_TO: "" } })).rejects.toThrow(
      "newer-week needs WEEK_FROM, WEEK_TO, SKIPPED_FROM and SKIPPED_TO",
    );
    await expect(run(command, { env: { ...env, PR_URL: "" } })).rejects.toThrow("newer-week needs PR_URL");
  });

  it("prints the PR's stored report, or nothing", async () => {
    const artifacts: Artifact[] = [{ name: "content-report-b2", runId: 20, expired: false, trusted: true }];
    const github: GitHubReader = {
      pullsOfCommit: async () => [],
      commitsOfPull: async () => [
        { sha: "a1", bot: true },
        { sha: "b2", bot: true },
      ],
      artifactsNamed: async (name) => artifacts.filter((a) => a.name === name),
      openPulls: async () => [],
    };
    expect((await run({ action: "stored", pr: 7 }, { github })).out).toEqual(["20 content-report-b2"]);
    artifacts.length = 0;
    expect((await run({ action: "stored", pr: 7 }, { github })).out).toEqual([]);
  });
});

import { describe, expect, it } from "vitest";
import { changeEntry, changeReport } from "../test-helpers/reports";
import type { Report } from "./report-schema";
import { runStateFromEnv, summarize, type RunState } from "./summary";

/** A run that handled a sheet or mail and opened its PR. */
const done = (overrides: Partial<RunState> = {}): RunState => ({
  fetched: true,
  mail: ["2026-11-08 09:12: sheet (newest)"],
  handled: true,
  job: "success",
  agent: "success",
  download: "success",
  apply: "success",
  changed: true,
  pr: "success",
  prAction: "opened",
  prUrl: "https://github.com/o/r/pull/7",
  ...overrides,
});

/**
 * An events report whose events have these outcomes (`created`, its id the title in lower case, or a refused title and
 * `refused: <reason>`).
 */
const report = (...outcomes: [string, string][]): Report => ({
  kind: "events",
  events: outcomes.map(([title, outcome]) =>
    outcome === "created"
      ? { outcome: { kind: "created", id: title.toLowerCase() }, questions: [] }
      : { title, outcome: { kind: "refused", reason: outcome.slice(9) }, questions: [] },
  ),
  questions: [],
  droppedAttachments: [],
});

const WEEK_ENDS = { "2026-10-19": "2026-10-25", "2026-10-26": "2026-11-01" } as const;

/** A sheet report whose weeks (by start date) have these outcomes (`corrected` or `refused: <reason>`). */
const sheetReport = (...outcomes: [keyof typeof WEEK_ENDS, string][]): Report => ({
  kind: "sheet",
  weeks: outcomes.map(([from, outcome]) => ({
    validFrom: from,
    validTo: WEEK_ENDS[from],
    outcome: outcome === "corrected" ? { kind: "corrected" } : { kind: "refused", reason: outcome.slice(9) },
    summary: "s",
    questions: [],
  })),
  questions: [],
});

const text = (result: { lines: string[] }) => result.lines.join("\n");

describe("summarize", () => {
  it("lists the mail and the PR, without an error", () => {
    const result = summarize("sheet", done({ prAction: "updated" }), sheetReport(["2026-10-19", "corrected"]));
    expect(result.lines).toEqual([
      "## Service sheet",
      "",
      "- 2026-11-08 09:12: sheet (newest)",
      "",
      "PR updated: https://github.com/o/r/pull/7",
    ]);
    expect(result.error).toBeUndefined();
  });

  it("says when the mail could not be read or there was none", () => {
    expect(text(summarize("sheet", done({ fetched: false, mail: [], handled: false }), undefined))).toBe(
      "## Service sheet\n\nThe mail could not be read.\n",
    );
    expect(text(summarize("events", done({ mail: [], handled: false }), undefined))).toBe(
      "## Events\n\nNo new mail.\n",
    );
  });

  it("names the first failed step, which leaves the sheet or mail unread", () => {
    const line = (kind: "sheet" | "events", state: Partial<RunState>) =>
      summarize(kind, done(state), undefined).lines[4];
    expect(line("sheet", { agent: "failure" })).toBe(
      "The agent's run failed: the sheet stays unread and the next run retries it.",
    );
    expect(line("events", { job: "failure" })).toBe(
      "The event job failed after the agent's run (see the log): the mail stays unread for the next run.",
    );
    expect(line("sheet", { download: "failure" })).toMatch(/^The sheet job failed after the agent's run/);
    expect(line("sheet", { apply: "failure" })).toMatch(/^The change or the report was not accepted/);
    expect(line("sheet", { pr: "failure" })).toMatch(/^The commit or PR failed/);
    expect(summarize("sheet", done({ agent: "failure" }), undefined).error).toBeUndefined();
  });

  it("fails a sheet run with a week not published, and lists it", () => {
    const result = summarize(
      "sheet",
      done({ changed: false }),
      sheetReport(["2026-10-19", "refused: overlaps"], ["2026-10-26", "corrected"]),
    );
    expect(text(result)).toContain(
      "Nothing changed: no PR.\n\nWeeks not published:\n- 19.–25. 10. 2026: refused: overlaps",
    );
    expect(text(result)).not.toContain("26. 10.–1. 11. 2026");
    expect(result.error).toMatch(/^A week was refused/);
  });

  it("fails a sheet run for the parish's mail it could not handle", () => {
    for (const state of [{ noDocx: 1 }, { noWeek: 1 }, { unhandled: 2 }]) {
      expect(summarize("sheet", done({ handled: false, ...state }), undefined).error).toBeDefined();
    }
    expect(text(summarize("sheet", done({ handled: false, noDocx: 2 }), undefined))).toContain(
      "2 message(s) from the parish had no DOCX or several",
    );
  });

  it("fails a sheet run that named an older week and changed nothing while the newest is not staged", () => {
    const newerWeek = {
      week: { validFrom: "2026-11-08", validTo: "2026-11-15" },
      skipped: { validFrom: "2026-11-15", validTo: "2026-11-22" },
    };
    const report = sheetReport(["2026-10-19", "corrected"]);
    const quiet = summarize("sheet", done({ changed: false, newerWeek }), report, { today: "2026-11-12" });
    expect(text(quiet)).toContain(
      "The mail named the week 8.–15. 11. 2026; the DOCX's newest week, 15.–22. 11. 2026, was not handled: it is " +
        "not staged yet. Nothing changed in the named week: ask the parish",
    );
    expect(quiet.error).toBeDefined();
    // Once the named week has ended, the newest is likely the one meant.
    expect(text(summarize("sheet", done({ changed: false, newerWeek }), report, { today: "2026-11-16" }))).toContain(
      "The named week has ended, so the newest one is likely the one meant.",
    );
    // Staged already, or a PR to comment on: nothing to tell here.
    const staged = summarize("sheet", done({ changed: false, newerWeek, newerWeekStaged: true }), report);
    expect(text(staged)).not.toContain("newest week");
    expect(staged.error).toBeUndefined();
    expect(summarize("sheet", done({ newerWeek }), report).error).toBeUndefined();
  });

  it("lists the refused events beside a PR, every event's outcome without one, and fails a mail that added nothing", () => {
    const events = report(["Pouť", "created"], ["Koncert", "refused: a duplicate"]);
    const opened = summarize("events", done(), events);
    expect(opened.lines.slice(4)).toEqual([
      "PR opened: https://github.com/o/r/pull/7",
      "",
      "- Koncert: refused: a duplicate",
    ]);
    // Without a PR the created events are listed too, named by their records.
    const failed = summarize("events", done({ pr: "failure" }), events, { eventTitle: (id) => `${id} (record)` });
    expect(failed.lines.slice(-2)).toEqual(["- pouť (record): created", "- Koncert: refused: a duplicate"]);
    expect(opened.error).toBeUndefined();
    const refused = summarize("events", done({ changed: false }), report(["Koncert", "refused: a duplicate"]));
    expect(refused.lines[4]).toBe("Nothing new in the mail (every event refused, or no event in it): refused, no PR.");
    expect(refused.error).toBe("The mail added nothing. See the job summary.");
  });

  it("fails an events run for incomplete mail or a known sender's failed DKIM", () => {
    expect(text(summarize("events", done({ handled: false, incomplete: 1 }), undefined))).toContain(
      "1 mail(s) from an accepted sender had neither an attachment nor a subject and a text.",
    );
    const dkim = summarize("events", done({ handled: false, knownDkim: "kuřim.cz" }), undefined);
    expect(text(dkim)).toContain("Mail from kuřim.cz failed the DKIM check");
    expect(dkim.error).toBeDefined();
  });
});

describe("summarize a change", () => {
  const refusals = [
    { request: "Plakát na pouť", reason: "an event" },
    { request: "Nová budova", reason: "a venue" },
  ];
  const report = changeReport(
    [
      changeEntry("web-links.json", "Biskupství"),
      changeEntry("parish-council.json", "Zápis"),
      changeEntry("web-links.json", "Charita"),
    ],
    { refused: refusals },
  );

  it("lists the files with their number of changes and the refusals' count, never their text", () => {
    const result = summarize("change", done(), report);
    expect(result.lines).toEqual([
      "## Content change",
      "",
      "- 2026-11-08 09:12: sheet (newest)",
      "",
      "PR opened: https://github.com/o/r/pull/7",
      "",
      "- the links (`web-links.json`): 2 changes",
      "- the parish council (`parish-council.json`): 1 change",
      "- 2 requests refused",
    ]);
    expect(text(result)).not.toContain("Plakát");
    expect(result.error).toBeUndefined();
    expect(summarize("change", done({ job: "failure" }), report).lines[4]).toBe(
      "The change job failed after the agent's run (see the log): the mail stays unread for the next run.",
    );
  });

  it("fails an accepted mail that changed nothing", () => {
    const refused = summarize("change", done({ changed: false }), changeReport([], { refused: refusals.slice(1) }));
    const where = "The reasons are in `report.json` of the run's artifact.";
    expect(refused.lines.slice(4)).toEqual([
      `Nothing changed by the mail (every request refused): refused, no PR. ${where}`,
      "",
      "- 1 request refused",
    ]);
    expect(refused.error).toBe("The mail changed nothing. See the job summary.");
    expect(summarize("change", done({ changed: false }), undefined).lines[4]).toBe(
      "Nothing changed by the mail (every request refused, or none in it): refused, no PR.",
    );
  });

  it("says when the agent found nothing to change, with the count of its notes and never their text", () => {
    const note = {
      id: "Q1",
      blocking: false,
      status: "open" as const,
      where: "31. 12. 2026",
      text: "Already on the site.",
    };
    const result = summarize("change", done({ changed: false }), changeReport([], { questions: [note] }));
    expect(result.lines.slice(4)).toEqual([
      "Nothing changed by the mail (the agent found nothing to change in it): refused, no PR. " +
        "The reasons are in `report.json` of the run's artifact.",
      "",
      "- 1 note of the agent on the mail",
    ]);
    expect(text(result)).not.toContain("Already");
  });

  it("fails a change run for incomplete mail or a known sender's failed DKIM", () => {
    expect(summarize("change", done({ handled: false, incomplete: 1 }), undefined).error).toBe(
      "1 mail(s) from an accepted sender had nothing to read. See the job summary.",
    );
    expect(summarize("change", done({ handled: false, knownDkim: "kuřim.cz" }), undefined).error).toBe(
      "Mail from kuřim.cz failed the DKIM check. See the job summary.",
    );
  });
});

describe("runStateFromEnv", () => {
  it("reads the step outputs, tolerating missing and broken values", () => {
    expect(
      runStateFromEnv({
        FETCHED: "true",
        SUMMARY: '["a","b"]',
        HANDLED: "42",
        JOB_RESULT: "success",
        AGENT: "failure",
        CHANGED: "false",
        PR_ACTION: "opened",
        NO_DOCX: "2",
        WEEK_FROM: "2026-11-08",
        WEEK_TO: "2026-11-15",
        SKIPPED_FROM: "2026-11-15",
        SKIPPED_TO: "2026-11-22",
      }),
    ).toEqual({
      fetched: true,
      mail: ["a", "b"],
      handled: true,
      job: "success",
      agent: "failure",
      download: "",
      apply: "",
      changed: false,
      pr: "",
      prAction: "opened",
      noDocx: 2,
      noWeek: 0,
      unhandled: 0,
      newerWeek: {
        week: { validFrom: "2026-11-08", validTo: "2026-11-15" },
        skipped: { validFrom: "2026-11-15", validTo: "2026-11-22" },
      },
      incomplete: 0,
    });
    const empty = runStateFromEnv({ SUMMARY: "not json", AGENT: "weird", NO_WEEK: "x" });
    expect(empty.mail).toEqual([]);
    expect(empty.agent).toBe("");
    expect(empty.noWeek).toBe(0);
    expect(empty.changed).toBeUndefined();
    // A newer week needs all four dates.
    expect(
      runStateFromEnv({ WEEK_FROM: "2026-11-08", WEEK_TO: "2026-11-15", SKIPPED_FROM: "2026-11-15" }),
    ).not.toHaveProperty("newerWeek");
  });
});

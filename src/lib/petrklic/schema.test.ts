import { describe, expect, it } from "vitest";
import { problemPaths } from "@/test/content-checks";
import type { PetrklicRecord } from "@/content/types/petrklic";
import { petrklicFileSchema, petrklicRecordSchema } from "./schema";

const record = (fields: Partial<PetrklicRecord> = {}): PetrklicRecord => ({
  year: 2026,
  number: 1,
  pageCount: 36,
  ...fields,
});

describe("petrklicRecordSchema", () => {
  it("accepts an issue, with and without a note and a rev", () => {
    expect(petrklicRecordSchema.parse(record())).toEqual(record());
    expect(petrklicRecordSchema.parse(record({ note: "mimořádné" }))).toEqual(record({ note: "mimořádné" }));
    expect(petrklicRecordSchema.parse(record({ rev: 2 }))).toEqual(record({ rev: 2 }));
  });

  it.each<[string, Partial<PetrklicRecord>, string]>([
    ["a year before the first volume", { year: 2005 }, "year"],
    ["a year that is not whole", { year: 2026.5 }, "year"],
    ["number 0", { number: 0 }, "number"],
    ["no pages", { pageCount: 0 }, "pageCount"],
    ["an empty note", { note: " " }, "note"],
    ["a note without a letter or digit", { note: "–!" }, "note"],
    ["rev 1", { rev: 1 }, "rev"],
  ])("refuses %s", (_, fields, path) => {
    expect(problemPaths(petrklicRecordSchema.safeParse(record(fields)))).toContain(path);
  });

  it("refuses an unknown field", () => {
    expect(petrklicRecordSchema.safeParse({ ...record(), id: "2026-1" }).success).toBe(false);
  });
});

describe("petrklicFileSchema", () => {
  const head = {
    texts: { lead: "Zpravodaj farnosti.", current: "Nejnovější číslo.", home: "Nové číslo." },
    editorial: { email: "petrklic@example.com", editors: ["Jana"], coverDesign: "Pája" },
  };
  const issues = (...list: PetrklicRecord[]) => ({ ...head, issues: list });

  it("refuses a file without its texts or its editorial, and an editorial without editors", () => {
    const { texts, ...noTexts } = issues(record());
    const { editorial, ...noEditorial } = issues(record());
    expect(problemPaths(petrklicFileSchema.safeParse(noTexts))).toEqual(["texts"]);
    expect(problemPaths(petrklicFileSchema.safeParse(noEditorial))).toEqual(["editorial"]);
    const noEditors = { ...issues(record()), editorial: { ...editorial, editors: [] } };
    expect(problemPaths(petrklicFileSchema.safeParse(noEditors))).toEqual(["editorial.editors"]);
    expect(problemPaths(petrklicFileSchema.safeParse({ ...issues(record()), texts: { ...texts, home: " " } }))).toEqual(
      ["texts.home"],
    );
  });

  it("accepts issues newest first, two parts of one issue too", () => {
    expect(petrklicFileSchema.safeParse(issues(record({ number: 2 }), record())).success).toBe(true);
    const parts = issues(record({ note: "2. část" }), record({ note: "1. část" }), record({ year: 2025, number: 4 }));
    expect(petrklicFileSchema.safeParse(parts).success).toBe(true);
  });

  it("refuses issues out of order", () => {
    expect(problemPaths(petrklicFileSchema.safeParse(issues(record(), record({ number: 2 }))))).toEqual(["issues.1"]);
  });

  it("refuses a taken id, also two parts with the same note", () => {
    expect(problemPaths(petrklicFileSchema.safeParse(issues(record(), record())))).toEqual(["issues.1"]);
    const same = issues(record({ note: "1. část" }), record({ note: "1. Část" }));
    expect(problemPaths(petrklicFileSchema.safeParse(same))).toEqual(["issues.1"]);
  });
});

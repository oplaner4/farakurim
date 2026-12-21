import { describe, expect, it } from "vitest";
import council from "@/content/parish-council.json";
import priests from "@/content/native-priests.json";
import synod from "@/content/synod.json";
import { problemPaths } from "@/test/content-checks";
import { nativePriestsFileSchema, parishCouncilFileSchema, synodFileSchema } from "./schema";

const copy = <T>(value: T): T => structuredClone(value);
const meeting = (date: string) => ({ date, html: "<p>Zápis.</p>" });

describe("parishCouncilFileSchema", () => {
  it("accepts the council's file", () => {
    expect(problemPaths(parishCouncilFileSchema.safeParse(council))).toEqual([]);
  });

  it("refuses an unknown key", () => {
    expect(problemPaths(parishCouncilFileSchema.safeParse({ ...copy(council), chair: "x" }))).toEqual([""]);
  });

  it("refuses an empty e-mail and a blank report", () => {
    const file = copy(council);
    file.council.email = "  ";
    file.meetings[0].html = " \n ";
    expect(problemPaths(parishCouncilFileSchema.safeParse(file))).toEqual(["council.email", "meetings.0.html"]);
  });

  it("refuses a report with markup outside the allowed list", () => {
    const file = copy(council);
    file.meetings[0].html = "<p>Zápis.</p><script>alert(1)</script>";
    expect(problemPaths(parishCouncilFileSchema.safeParse(file))).toEqual(["meetings.0.html"]);
  });

  it("refuses a term that ends before it starts", () => {
    const file = copy(council);
    file.council.term = { from: "2028-11-01", to: "2023-11-01" };
    expect(problemPaths(parishCouncilFileSchema.safeParse(file))).toEqual(["council.term"]);
  });

  it("refuses a member listed twice", () => {
    const file = copy(council);
    file.council.members.push(file.council.members[0]);
    expect(problemPaths(parishCouncilFileSchema.safeParse(file))).toEqual(["council.members"]);
  });

  it("refuses meetings out of newest-first order, and two of one day", () => {
    const older = { ...copy(council), meetings: [meeting("2026-01-01"), meeting("2026-02-01")] };
    expect(problemPaths(parishCouncilFileSchema.safeParse(older))).toEqual(["meetings.1"]);
    const same = { ...copy(council), meetings: [meeting("2026-01-01"), meeting("2026-01-01")] };
    expect(problemPaths(parishCouncilFileSchema.safeParse(same))).toEqual(["meetings.1"]);
  });
});

describe("nativePriestsFileSchema", () => {
  it("accepts the native priests' file", () => {
    expect(problemPaths(nativePriestsFileSchema.safeParse(priests))).toEqual([]);
  });

  it("refuses an unknown key and an empty name", () => {
    const file = copy(priests);
    file.priests[0].name = " ";
    expect(problemPaths(nativePriestsFileSchema.safeParse({ ...file, x: 1 }))).toEqual(["priests.0.name", ""]);
  });

  it("refuses a priest listed twice", () => {
    const file = copy(priests);
    file.priests.push(file.priests[0]);
    expect(problemPaths(nativePriestsFileSchema.safeParse(file))).toEqual([`priests.${file.priests.length - 1}`]);
  });
});

describe("synodFileSchema", () => {
  it("accepts the synod's file", () => {
    expect(problemPaths(synodFileSchema.safeParse(synod))).toEqual([]);
  });

  it("refuses a file outside the uploads, an empty label and an unknown key", () => {
    const file = copy(synod);
    file.files[0].href = "https://example.com/letak.pdf";
    file.files[1].label = "";
    expect(problemPaths(synodFileSchema.safeParse({ ...file, x: 1 }))).toEqual(["files.0.href", "files.1.label", ""]);
  });

  it("refuses a file linked twice", () => {
    const file = copy(synod);
    file.files.push(file.files[0]);
    expect(problemPaths(synodFileSchema.safeParse(file))).toEqual([`files.${file.files.length - 1}`]);
  });
});

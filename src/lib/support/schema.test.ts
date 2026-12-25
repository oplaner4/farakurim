import { describe, expect, it } from "vitest";
import support from "@/content/support.json";
import archive from "@/content/support-archive.json";
import { problemPaths } from "@/test/content-checks";
import type { PastProject, SupportPage } from "@/content/types/support";
import { supportArchiveFileSchema, supportFileSchema } from "./schema";

// The rules are tested on a small sample, so a change of the real content never breaks them (.claude/rules/tests.md).
const place = () => ({ name: "Kuřim", color: "blue" as const });
const project = () => ({ place: place(), budget: 1000, grants: 0, gifts: 100 });
const supportSample: { support: SupportPage } = {
  support: {
    year: 2026,
    asOf: "2026-09-30",
    projects: [
      { ...project(), id: "fara", title: "Fara", description: "Oprava krovu.", variableSymbol: "5555" },
      { ...project(), id: "kostel", title: "Kostel", description: "Oprava střechy.", variableSymbol: "6666" },
    ],
    regularGifts: { variableSymbol: "1111", received: 500 },
    puls: [
      { year: 2025, assessed: 100, fromDonors: null, fromCollections: 100 },
      { year: 2026, assessed: 100, fromDonors: null, fromCollections: null },
    ],
    pulsUrl: "https://example.org/puls",
    pastoralUrl: "https://example.org/pastorace",
  },
};
const account = (year: number) => ({ year, works: "údržba", budget: null, grants: null, gifts: null, costs: 100 });
const archiveSample: { projects: PastProject[] } = {
  projects: [
    { id: "fara", title: "Fara", place: place(), summary: "Oprava fary.", years: [account(2025)] },
    { id: "kostel", title: "Kostel", place: place(), summary: "Oprava.", years: [account(2025), account(2024)] },
  ],
};

describe("supportFileSchema", () => {
  const copy = () => structuredClone(supportSample);
  const check = (file: unknown) => problemPaths(supportFileSchema.safeParse(file));

  it("accepts the support page's file", () => {
    expect(check(support)).toEqual([]);
    expect(check(supportSample)).toEqual([]);
  });

  it("refuses an unknown key and a blank description", () => {
    const file = copy();
    file.support.projects[0].description = " ";
    expect(check({ ...file, x: 1 })).toEqual(["support.projects.0.description", ""]);
  });

  it("refuses an amount that is not whole or is negative, and a budget of 0", () => {
    const file = copy();
    file.support.projects[0].grants = 1.5;
    file.support.projects[0].gifts = -1;
    file.support.projects[0].budget = 0;
    expect(check(file)).toEqual(["support.projects.0.budget", "support.projects.0.grants", "support.projects.0.gifts"]);
  });

  it("refuses a variable symbol that is not digits, and one used twice", () => {
    const file = copy();
    file.support.projects[0].variableSymbol = "55A5";
    file.support.regularGifts.variableSymbol = file.support.projects[1].variableSymbol;
    expect(check(file)).toEqual(["support.projects.0.variableSymbol", "support.regularGifts.variableSymbol"]);
  });

  it("refuses a church colour the site does not have, and a project id used twice", () => {
    const file = copy();
    file.support.projects[0].place.color = "red" as never;
    expect(check(file)).toEqual(["support.projects.0.place.color"]);
    const twice = copy();
    twice.support.projects.push({ ...twice.support.projects[0], variableSymbol: "424242" });
    expect(check(twice)).toEqual([`support.projects.${twice.support.projects.length - 1}`]);
  });

  it("refuses a date outside the projects' year and Fond PULS years out of oldest-first order", () => {
    const file = copy();
    file.support.asOf = `${file.support.year - 1}-12-31`;
    file.support.puls.reverse();
    expect(check(file)).toEqual(["support.puls", "support.asOf"]);
  });
});

describe("supportArchiveFileSchema", () => {
  const copy = () => structuredClone(archiveSample);
  const check = (file: unknown) => problemPaths(supportArchiveFileSchema.safeParse(file));

  it("accepts the past projects' file", () => {
    expect(check(archive)).toEqual([]);
    expect(check(archiveSample)).toEqual([]);
  });

  it("refuses an unknown key and a blank summary", () => {
    const file = copy();
    file.projects[0].summary = "";
    expect(check({ ...file, x: 1 })).toEqual(["projects.0.summary", ""]);
  });

  it("refuses an amount that is not whole, years out of newest-first order, and a project id used twice", () => {
    const file = copy();
    file.projects[0].years[0].costs = 2.5;
    file.projects[1].years.reverse();
    expect(check(file)).toEqual(["projects.0.years.0.costs", "projects.1.years"]);
    const twice = copy();
    twice.projects.push(twice.projects[0]);
    expect(check(twice)).toEqual([`projects.${twice.projects.length - 1}`]);
  });
});

import { describe, expect, it } from "vitest";
import activities from "@/content/activities.json";
import groups from "@/content/groups.json";
import education from "@/content/religious-education.json";
import { problemPaths } from "@/test/content-checks";
import { activitiesFileSchema, groupsFileSchema, religiousEducationFileSchema } from "./schema";

const copy = <T>(value: T): T => structuredClone(value);

describe("activitiesFileSchema", () => {
  it("accepts the activities' file", () => {
    expect(problemPaths(activitiesFileSchema.safeParse(activities))).toEqual([]);
  });

  it("refuses an unknown key and a blank contact", () => {
    const file = copy(activities);
    file.groups[0].activities[0].contacts = " ";
    expect(problemPaths(activitiesFileSchema.safeParse({ ...file, x: 1 }))).toEqual([
      "groups.0.activities.0.contacts",
      "",
    ]);
  });

  it("refuses a route the site does not have, naming the ones it has", () => {
    const file = copy(activities);
    file.groups[0].activities[0] = { ...file.groups[0].activities[0], href: "schol" };
    const result = activitiesFileSchema.safeParse(file);
    expect(problemPaths(result)).toEqual(["groups.0.activities.0.href"]);
    expect(result.error?.issues[0].message).toContain('"schola"');
  });

  it("refuses an activity named twice in a group, and a group id used twice", () => {
    const file = copy(activities);
    file.groups[0].activities.push(file.groups[0].activities[0]);
    file.groups.push(file.groups[1]);
    expect(problemPaths(activitiesFileSchema.safeParse(file))).toEqual([
      `groups.0.activities.${file.groups[0].activities.length - 1}`,
      `groups.${file.groups.length - 1}`,
    ]);
  });
});

describe("groupsFileSchema", () => {
  it("accepts the group pages' file", () => {
    expect(problemPaths(groupsFileSchema.safeParse(groups))).toEqual([]);
  });

  it("refuses an unknown key and a blank tagline", () => {
    const file = copy(groups);
    file.groups[0].tagline = "";
    expect(problemPaths(groupsFileSchema.safeParse({ ...file, x: 1 }))).toEqual(["groups.0.tagline", ""]);
  });

  it("refuses a route the site does not have", () => {
    const file = copy(groups);
    file.groups[0].href = "schol";
    expect(problemPaths(groupsFileSchema.safeParse(file))).toEqual(["groups.0.href"]);
  });

  it("refuses a photo count that is not a positive whole number", () => {
    for (const photos of [0, 1.5]) {
      const file = copy(groups);
      file.groups[0].photos = photos;
      expect(problemPaths(groupsFileSchema.safeParse(file)), String(photos)).toEqual(["groups.0.photos"]);
    }
  });

  it("refuses an office address marker that is not true", () => {
    const file = copy(groups);
    file.groups[0].where = { name: "Fara", address: { office: false } } as never;
    expect(problemPaths(groupsFileSchema.safeParse(file))).toEqual(["groups.0.where.address"]);
  });

  it("refuses a hero outside the uploads and a group id used twice", () => {
    const file = copy(groups);
    file.groups[0].hero!.src = "https://example.com/a.webp";
    file.groups.push(file.groups[1]);
    expect(problemPaths(groupsFileSchema.safeParse(file))).toEqual([
      "groups.0.hero.src",
      `groups.${file.groups.length - 1}`,
    ]);
  });
});

describe("religiousEducationFileSchema", () => {
  it("accepts the religious education's file", () => {
    expect(problemPaths(religiousEducationFileSchema.safeParse(education))).toEqual([]);
  });

  it("refuses an unknown key and a blank teacher", () => {
    const file = copy(education);
    file.religiousEducation.schools[0].rows[0].teacher = " ";
    expect(problemPaths(religiousEducationFileSchema.safeParse({ ...file, x: 1 }))).toEqual([
      "religiousEducation.schools.0.rows.0.teacher",
      "",
    ]);
  });

  it("refuses a school year that is not two following years", () => {
    for (const schoolYear of ["2026", "2026/2028"]) {
      const file = copy(education);
      file.religiousEducation.schoolYear = schoolYear;
      expect(problemPaths(religiousEducationFileSchema.safeParse(file)), schoolYear).toEqual([
        "religiousEducation.schoolYear",
      ]);
    }
  });

  it("refuses a school without classes, a school listed twice and a form outside the uploads", () => {
    const file = copy(education);
    file.religiousEducation.schools[0].rows = [];
    file.religiousEducation.schools.push(file.religiousEducation.schools[1]);
    file.religiousEducation.applicationForm = "https://example.com/form.jpg";
    expect(problemPaths(religiousEducationFileSchema.safeParse(file)).sort()).toEqual(
      [
        "religiousEducation.applicationForm",
        "religiousEducation.schools.0.rows",
        `religiousEducation.schools.${file.religiousEducation.schools.length - 1}`,
      ].sort(),
    );
  });
});

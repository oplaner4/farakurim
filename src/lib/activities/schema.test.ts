import { describe, expect, it } from "vitest";
import activities from "@/content/activities.json";
import groups from "@/content/groups.json";
import education from "@/content/religious-education.json";
import { problemPaths } from "@/test/content-checks";
import type { ReligiousEducation } from "@/content/types/activities";
import {
  activitiesFileSchema,
  groupsFileSchema,
  religiousEducationFileSchema,
  type StoredActivityGroup,
  type StoredGroupPage,
} from "./schema";

const copy = <T>(value: T): T => structuredClone(value);

// The rules are tested on a small sample, so a change of the real content never breaks them (.claude/rules/tests.md).
const activitiesSample: { groups: StoredActivityGroup[] } = {
  groups: [
    { id: "pravidelne", title: "Pravidelné", color: "green", activities: [{ name: "Úklid", contacts: "Jan Novák" }] },
    { id: "rocni", title: "Roční", color: "blue", activities: [{ name: "Farní den", contacts: "hledáme" }] },
  ],
};
const groupsSample: { groups: StoredGroupPage[] } = {
  groups: [
    {
      id: "schola",
      name: "Schola",
      note: "zpíváme",
      href: "schola",
      tagline: "Jsme parta.",
      hero: { src: "/uploads/skupiny/uvod.webp", small: "/uploads/skupiny/uvod-nahled.webp", alt: "Schola" },
      where: { name: "Fara", address: { office: true } },
      photos: 2,
    },
    { id: "sbor", name: "Sbor", note: "zpíváme", href: "schola", tagline: "Jsme sbor." },
  ],
};
const lesson = () => ({ grade: "1.", day: "pátek", time: "12:15–13:00", room: "učebna", teacher: "Eva Nová" });
const educationSample: { religiousEducation: ReligiousEducation } = {
  religiousEducation: {
    schoolYear: "2026/2027",
    schools: [
      { id: "tyrsova", name: "ZŠ Tyršova", rows: [lesson()] },
      { id: "jungmannova", name: "ZŠ Jungmannova", rows: [lesson()] },
    ],
    applicationForm: "/uploads/vyuka/prihlaska.jpg",
    rules: "/uploads/vyuka/zasady.pdf",
    contact: { name: "Eva Nová", role: "asistentka" },
  },
};

describe("activitiesFileSchema", () => {
  it("accepts the activities' file", () => {
    expect(problemPaths(activitiesFileSchema.safeParse(activities))).toEqual([]);
    expect(problemPaths(activitiesFileSchema.safeParse(activitiesSample))).toEqual([]);
  });

  it("refuses an unknown key and a blank contact", () => {
    const file = copy(activitiesSample);
    file.groups[0].activities[0].contacts = " ";
    expect(problemPaths(activitiesFileSchema.safeParse({ ...file, x: 1 }))).toEqual([
      "groups.0.activities.0.contacts",
      "",
    ]);
  });

  it("refuses a route the site does not have, naming the ones it has", () => {
    const file = copy(activitiesSample);
    file.groups[0].activities[0] = { ...file.groups[0].activities[0], href: "schol" as never };
    const result = activitiesFileSchema.safeParse(file);
    expect(problemPaths(result)).toEqual(["groups.0.activities.0.href"]);
    expect(result.error?.issues[0].message).toContain('"schola"');
  });

  it("refuses an activity named twice in a group, and a group id used twice", () => {
    const file = copy(activitiesSample);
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
    expect(problemPaths(groupsFileSchema.safeParse(groupsSample))).toEqual([]);
  });

  it("refuses an unknown key and a blank tagline", () => {
    const file = copy(groupsSample);
    file.groups[0].tagline = "";
    expect(problemPaths(groupsFileSchema.safeParse({ ...file, x: 1 }))).toEqual(["groups.0.tagline", ""]);
  });

  it("refuses a route the site does not have", () => {
    const file = copy(groupsSample);
    file.groups[0].href = "schol" as never;
    expect(problemPaths(groupsFileSchema.safeParse(file))).toEqual(["groups.0.href"]);
  });

  it("refuses a photo count that is not a positive whole number", () => {
    for (const photos of [0, 1.5]) {
      const file = copy(groupsSample);
      file.groups[0].photos = photos;
      expect(problemPaths(groupsFileSchema.safeParse(file)), String(photos)).toEqual(["groups.0.photos"]);
    }
  });

  it("refuses an office address marker that is not true", () => {
    const file = copy(groupsSample);
    file.groups[0].where = { name: "Fara", address: { office: false } } as never;
    expect(problemPaths(groupsFileSchema.safeParse(file))).toEqual(["groups.0.where.address"]);
  });

  it("refuses a hero outside the uploads and a group id used twice", () => {
    const file = copy(groupsSample);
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
    expect(problemPaths(religiousEducationFileSchema.safeParse(educationSample))).toEqual([]);
  });

  it("refuses an unknown key and a blank teacher", () => {
    const file = copy(educationSample);
    file.religiousEducation.schools[0].rows[0].teacher = " ";
    expect(problemPaths(religiousEducationFileSchema.safeParse({ ...file, x: 1 }))).toEqual([
      "religiousEducation.schools.0.rows.0.teacher",
      "",
    ]);
  });

  it("refuses a school year that is not two following years", () => {
    for (const schoolYear of ["2026", "2026/2028"]) {
      const file = copy(educationSample);
      file.religiousEducation.schoolYear = schoolYear;
      expect(problemPaths(religiousEducationFileSchema.safeParse(file)), schoolYear).toEqual([
        "religiousEducation.schoolYear",
      ]);
    }
  });

  it("refuses a school without classes, a school listed twice and a form outside the uploads", () => {
    const file = copy(educationSample);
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

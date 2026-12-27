// The content files a change mail may change: what each holds (for the commit message and the PR body), the schema
// that checks it and the content tests that cover it. The guard, `pnpm change-content` and the agent's skill use it.

import type * as z from "zod";
import { activitiesFileSchema, groupsFileSchema, religiousEducationFileSchema } from "@/lib/activities/schema";
import { campFileSchema } from "@/lib/camp/schema";
import { chronicleFileSchema } from "@/lib/chronicle/schema";
import { parishFileSchema } from "@/lib/contacts/schema";
import { galleryFileSchema } from "@/lib/gallery/schema";
import { webLinksFileSchema } from "@/lib/links/schema";
import { nativityFileSchema } from "@/lib/nativity/schema";
import { nativePriestsFileSchema, parishCouncilFileSchema, synodFileSchema } from "@/lib/parish/schema";
import { petrklicFileSchema } from "@/lib/petrklic/schema";
import { massesFileSchema, scheduleExceptionsFileSchema } from "@/lib/services/schema";
import { supportArchiveFileSchema, supportFileSchema } from "@/lib/support/schema";
import { venueFileSchema } from "@/lib/venues/schema";
import { CONTENT_TESTS } from "../content-files";

export type ChangeFile = {
  /** What the file holds, in English, for the commit message and the PR body: "the parish council". */
  name: string;
  schema: z.ZodType;
  /** Its content tests, from the repo root; none for a file without a loader test. */
  tests: string[];
  /** Changed through this command only, never `put`. */
  command?: "pnpm add-exception" | "pnpm venue";
  /** The skill that runs `command`. */
  skill?: string;
};

const loaderTest = (name: string) => [`src/content/loaders/${name}.test.ts`];

/** By file name under src/content/: "parish-council.json". */
export const CHANGE_FILES: Readonly<Record<string, ChangeFile>> = {
  "masses.json": {
    name: "the regular schedule",
    schema: massesFileSchema,
    tests: [...CONTENT_TESTS.masses, ...CONTENT_TESTS.serviceSheets],
  },
  "parish.json": {
    name: "the parish's contacts",
    schema: parishFileSchema,
    tests: [...["parish", "venues", "groups", "web-links"].flatMap(loaderTest), ...CONTENT_TESTS.masses],
  },
  "parish-council.json": {
    name: "the parish council",
    schema: parishCouncilFileSchema,
    tests: loaderTest("parish-council"),
  },
  "native-priests.json": {
    name: "the native priests",
    schema: nativePriestsFileSchema,
    tests: loaderTest("native-priests"),
  },
  "synod.json": { name: "the synod files", schema: synodFileSchema, tests: [] },
  "activities.json": { name: "the activities", schema: activitiesFileSchema, tests: [] },
  "groups.json": { name: "the group pages", schema: groupsFileSchema, tests: loaderTest("groups") },
  "religious-education.json": {
    name: "religious education",
    schema: religiousEducationFileSchema,
    tests: [],
  },
  "camp.json": { name: "the camp", schema: campFileSchema, tests: loaderTest("camp") },
  "nativity.json": { name: "the nativity exhibition", schema: nativityFileSchema, tests: loaderTest("nativity") },
  "support.json": { name: "the support page", schema: supportFileSchema, tests: [] },
  "support-archive.json": { name: "the support archive", schema: supportArchiveFileSchema, tests: [] },
  "web-links.json": { name: "the links", schema: webLinksFileSchema, tests: loaderTest("web-links") },
  "chronicle.json": { name: "the chronicle", schema: chronicleFileSchema, tests: [] },
  "schedule-exceptions.json": {
    name: "the schedule exceptions",
    schema: scheduleExceptionsFileSchema,
    tests: CONTENT_TESTS.serviceSheets,
    command: "pnpm add-exception",
    skill: "parish-manage-exceptions",
  },
  "venues.json": {
    name: "the venues",
    schema: venueFileSchema,
    tests: CONTENT_TESTS.venues,
    command: "pnpm venue",
    skill: "parish-manage-venues",
  },
  "petrklic.json": { name: "the Petrklíč texts", schema: petrklicFileSchema, tests: loaderTest("petrklic") },
  "gallery.json": { name: "the gallery", schema: galleryFileSchema, tests: loaderTest("gallery") },
};

/** The JSON files of src/content/ no change mail may touch: the service sheets, and the design's sample of the camp's page. */
export const LEFT_OUT: readonly string[] = ["service-sheets.json", "camp-page.sample.json"];

const PREFIX = "src/content/";

/** "src/content/parish-council.json" -> its entry; undefined for any other path. */
export const changeFile = (repoPath: string): ChangeFile | undefined => {
  if (!repoPath.startsWith(PREFIX)) return undefined;
  const file = repoPath.slice(PREFIX.length);
  return Object.hasOwn(CHANGE_FILES, file) ? CHANGE_FILES[file] : undefined;
};

/** "the parish council", "the parish council and the groups", "3 content files". */
export const changeNames = (files: string[]): string => {
  const names = files.map((file) => changeFile(file)?.name ?? file);
  return names.length <= 2 ? names.join(" and ") : `${names.length} content files`;
};

import type { ReligiousEducation } from "@/content/types/activities";
import data from "@/content/religious-education.json";
import { religiousEducationFileSchema } from "@/lib/activities/schema";
import { parseOrThrow } from "@/lib/shared/parse";

// Výuka náboženství (design/DESIGN.md §24), src/content/religious-education.json: from the old site's
// /vyuka_nabozenstvi. Update each September. Checked on import, so a broken file fails the build naming the field.

export const religiousEducation: ReligiousEducation = parseOrThrow(
  religiousEducationFileSchema,
  data,
  "src/content/religious-education.json",
).religiousEducation;

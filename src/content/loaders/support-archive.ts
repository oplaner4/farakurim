import type { PastProject } from "@/content/types/support";
import data from "@/content/support-archive.json";
import { supportArchiveFileSchema } from "@/lib/support/schema";
import { parseOrThrow } from "@/lib/shared/parse";

/*
 * Starší projekty (design/DESIGN.md §28), src/content/support-archive.json: the yearly accounts of the finished
 * repairs, from the old site's /financni_podpora/starsi, rounded to whole Kč. Newest year first; `null` = not
 * recorded. Checked on import, so a broken file fails the build naming the field.
 */
export const pastProjects: PastProject[] = parseOrThrow(
  supportArchiveFileSchema,
  data,
  "src/content/support-archive.json",
).projects;

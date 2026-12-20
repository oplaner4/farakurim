import type { SynodFile } from "@/content/types/parish";
import data from "@/content/synod.json";
import { synodFileSchema } from "@/lib/parish/schema";
import { parseOrThrow } from "@/lib/shared/parse";

// Synoda 2021–2023, src/content/synod.json: the parish's files of the page (its texts and the dioceses' syntheses
// stay in the page). Checked on import, so a broken file fails the build naming the field.

export const synodFiles: SynodFile[] = parseOrThrow(synodFileSchema, data, "src/content/synod.json").files;

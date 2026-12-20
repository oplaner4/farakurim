import type { ChronicleEra } from "@/content/types/chronicle";
import data from "@/content/chronicle.json";
import { chronicleFileSchema } from "@/lib/chronicle/schema";
import { parseOrThrow } from "@/lib/shared/parse";

/*
 * Kronika farnosti (design/DESIGN.md §26), src/content/chronicle.json: the old site's /kronika_prehled_udalosti,
 * word for word without the "L. P." before each year, sorted by year (the old page had 1833 and 1843 out of order).
 * Checked on import, so a broken file fails the build naming the field.
 */
export const chronicle: ChronicleEra[] = parseOrThrow(chronicleFileSchema, data, "src/content/chronicle.json").eras;

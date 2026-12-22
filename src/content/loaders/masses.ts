import type { Intentions, RegularService } from "@/content/types/services";
import { massesFileSchema } from "@/lib/services/schema";
import { parseOrThrow } from "@/lib/shared/parse";
import data from "@/content/masses.json";

// The regular weekly schedule and the texts of Pořad bohoslužeb (src/content/masses.json); the places the services name
// are code (`places` in content/masses.ts). Checked on import, so a broken file fails the build naming the field.

const parsed = parseOrThrow(massesFileSchema, data, "src/content/masses.json");

/**
 * Regular weekly schedule (source: /porad_bohosluzeb/). First-Friday and first-Saturday variants use `rule`;
 * the days of the service sheets (`content/service-sheets.json`) and the changes announced for later
 * (`content/schedule-exceptions.json`) replace it through `scheduleExceptions()`.
 */
export const regularServices: RegularService[] = parsed.regularServices;

/** Pořad bohoslužeb §14.1 (4)–(5). */
export const sacraments = parsed.sacraments;

/** Pořad bohoslužeb §14.1 (3a): the Intence card. */
export const intentions: Intentions = parsed.intentions;

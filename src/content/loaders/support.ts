import type { SupportPage } from "@/content/types/support";
import data from "@/content/support.json";
import { supportFileSchema } from "@/lib/support/schema";
import { parseOrThrow } from "@/lib/shared/parse";

/*
 * Finanční podpora (design/DESIGN.md §22), src/content/support.json: the projects of the year and the other ways to
 * give, as on the old site's /financni_podpora/aktualne. Amounts are whole Kč, valid on `asOf`; update them with each
 * statement. Checked on import, so a broken file fails the build naming the field.
 */
export const support: SupportPage = parseOrThrow(supportFileSchema, data, "src/content/support.json").support;

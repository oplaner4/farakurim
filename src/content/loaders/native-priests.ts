import type { NativePriest } from "@/content/types/parish";
import data from "@/content/native-priests.json";
import { nativePriestsFileSchema } from "@/lib/parish/schema";
import { parseOrThrow } from "@/lib/shared/parse";

// Kněží – rodáci kuřimské farnosti, src/content/native-priests.json: from the old site's page /knezi_rodaci, in its
// order (by birth). `ordained` keeps the old page's "ord. <year> Brno, <place>" wording, as it does not say what the
// place after the comma is. Checked on import, so a broken file fails the build naming the field.

export const nativePriests: NativePriest[] = parseOrThrow(
  nativePriestsFileSchema,
  data,
  "src/content/native-priests.json",
).priests;

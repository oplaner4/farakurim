import * as z from "zod";
import type { ChronicleEra } from "@/content/types/chronicle";
import { refuseRepeats } from "@/lib/shared/schema";

// The rules of Kronika farnosti, in one place: src/content/loaders/chronicle.ts checks src/content/chronicle.json with
// them when the site loads it.

const text = z.string().trim().min(1);

const entrySchema = z
  .strictObject({
    year: z.int(),
    until: z.int().optional(),
    text,
    milestone: z.boolean().optional(),
    link: z.strictObject({ label: text, href: z.url({ protocol: /^https$/ }) }).optional(),
  })
  .refine((entry) => entry.until === undefined || entry.until > entry.year, "a span must end after it starts");

const eraSchema = z.strictObject({
  id: text,
  title: text,
  entries: z
    .array(entrySchema)
    .min(1)
    .refine((entries) => entries.every((e, i) => i === 0 || entries[i - 1].year <= e.year), "must be in year order"),
}) satisfies z.ZodType<ChronicleEra>;

export const chronicleFileSchema = z
  .strictObject({ eras: z.array(eraSchema) })
  .superRefine(({ eras }, ctx) => refuseRepeats(eras, (e) => e.id, ["eras"], ctx));

import * as z from "zod";
import {
  type Intentions,
  type RegularService,
  type ServiceSheetsFile,
  PLACE_IDS,
  type ScheduleException,
  type ScheduleExceptionsFile,
  type ServiceSheetRecord,
} from "@/content/types/services";
import { clockMinutes } from "@/lib/shared/clock";
import { clockSchema, revSchema, yearlyBreakSchema } from "@/lib/shared/schema";
import { periodDates } from "./service-sheet";

// The rules of the service sheets, in one place: src/server/service-sheets.ts checks src/content/service-sheets.json
// with them when the site loads it, and scripts/lib/services/add-service-sheet.ts checks a new record and the file
// before the parish-create-service-sheet skill stages its PDF. The rules across sheets (their order, the events an
// announcement links) are sheetOrderProblems() and the content test's. The regular schedule's rules (src/content/masses.json,
// checked by src/content/loaders/masses.ts) are at the end.

const date = z.iso.date();
const text = z.string().trim().min(1);

const rowSchema = z.strictObject({
  time: clockSchema,
  place: text,
  title: text,
  detail: text.optional(),
  mass: z.boolean().optional(),
  service: z.boolean().optional(),
  changed: z.boolean().optional(),
});

const daySchema = z.strictObject({
  date,
  feast: text.optional(),
  solemnity: z.boolean().optional(),
  rows: z.array(rowSchema),
});

const announcementSchema = z.strictObject({
  category: z.enum(["change", "confession", "invitation", "thanks", "info"]),
  html: text,
  newsId: text.optional(),
});

/** The week a service sheet covers: its first and last day. */
export const sheetWeekSchema = z.object({ validFrom: date, validTo: date });

/** A ServiceSheetRecord (src/content/types/services.ts); its fields in the order the generated files write them. */
export const serviceSheetSchema = z
  .strictObject({
    ...sheetWeekSchema.shape,
    rev: revSchema,
    days: z.array(daySchema),
    announcements: z.array(announcementSchema),
  })
  .superRefine((sheet, ctx) => {
    if (sheet.validTo <= sheet.validFrom) {
      ctx.addIssue({ code: "custom", path: ["validTo"], message: "must be after validFrom" });
      return;
    }
    // The days the document shows: a date it leaves out has no services, as an empty day (sheetExceptions()). The
    // first and last day are always there, so a sheet cannot lose its week's start or end.
    const period = periodDates(sheet.validFrom, sheet.validTo);
    const dates = sheet.days.map((d) => d.date);
    const ends = [sheet.validFrom, sheet.validTo].filter((d) => !dates.includes(d));
    if (ends.length > 0) {
      ctx.addIssue({ code: "custom", path: ["days"], message: `missing ${ends.join(", ")}` });
    }
    dates.forEach((d, i) => {
      if (!period.includes(d)) {
        ctx.addIssue({ code: "custom", path: ["days", i, "date"], message: `${d} is outside the sheet's period` });
      } else if (i > 0 && d <= dates[i - 1]) {
        ctx.addIssue({
          code: "custom",
          path: ["days", i, "date"],
          message: "must be after the previous day (in date order, once)",
        });
      }
    });
    sheet.days.forEach((day, i) => {
      if (day.rows.some((r, j) => j > 0 && clockMinutes(r.time) < clockMinutes(day.rows[j - 1].time))) {
        ctx.addIssue({ code: "custom", path: ["days", i, "rows"], message: "must be in time order" });
      }
    });
  }) satisfies z.ZodType<ServiceSheetRecord>;

const serviceEntrySchema = z.strictObject({
  time: clockSchema,
  place: z.enum(PLACE_IDS),
  title: text.optional(),
  note: text.optional(),
});

/** A ScheduleException announced for later (src/content/schedule-exceptions.json). */
export const scheduleExceptionSchema = z.strictObject({
  date,
  services: z.array(serviceEntrySchema),
  reason: text.optional(),
}) satisfies z.ZodType<ScheduleException>;

/** The whole of src/content/service-sheets.json; src/server/service-sheets.ts and scripts/lib/services/add-service-sheet.ts parse it. */
export const serviceSheetsFileSchema = z.strictObject({
  sheets: z.array(serviceSheetSchema),
}) satisfies z.ZodType<ServiceSheetsFile>;

/** The whole of src/content/schedule-exceptions.json; src/content/loaders/schedule-exceptions.ts and the scripts parse it. */
export const scheduleExceptionsFileSchema = z.strictObject({
  exceptions: z.array(scheduleExceptionSchema),
}) satisfies z.ZodType<ScheduleExceptionsFile>;

const regularServiceSchema = z.strictObject({
  weekday: z.int().min(0).max(6),
  ...serviceEntrySchema.shape,
  rule: z.enum(["every", "first-in-month", "not-first-in-month"]).optional(),
  closed: yearlyBreakSchema.optional(),
}) satisfies z.ZodType<RegularService>;

/** A part of a sentence: the spaces around it count, so it is not trimmed. */
const phrase = z.string().regex(/\S/, "must not be empty");

const intentionsSchema = z.strictObject({
  intro: z.strictObject({ before: phrase, emphasis: phrase, after: phrase }),
  why: text,
  reasons: z.array(text).min(1),
  note: text,
}) satisfies z.ZodType<Intentions>;

/** The whole of src/content/masses.json: the regular schedule and the texts of Pořad bohoslužeb. */
export const massesFileSchema = z.strictObject({
  regularServices: z
    .array(regularServiceSchema)
    .min(1)
    .superRefine((services, ctx) =>
      services.forEach((service, i) => {
        // It gives way to a first-in-month variant: without one, the first week of the month would have no service.
        const hasVariant = services.some(
          (s) => s.rule === "first-in-month" && s.weekday === service.weekday && s.place === service.place,
        );
        if (service.rule === "not-first-in-month" && !hasVariant)
          ctx.addIssue({ code: "custom", path: [i], message: "has no first-in-month variant" });
      }),
    ),
  sacraments: z.strictObject({ confession: text, baptism: text }),
  intentions: intentionsSchema,
});

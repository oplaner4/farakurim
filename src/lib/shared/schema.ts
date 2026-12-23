import * as z from "zod";
import { CLOCK } from "./clock";
import { UPLOAD, UPLOADS_PATH } from "./uploads";

// The content field rules several content schemas share (src/lib/<group>/schema.ts). They live apart from the helpers
// they check (clock.ts, slug.ts, uploads.ts, revision.ts) because browser code imports those helpers, and zod's
// classic API cannot be tree-shaken: a schema next to a helper would ship all of zod to every page that uses it.

/** A content field holding a clock time ("9:30", CLOCK). */
export const clockSchema = z.string().regex(CLOCK, "must be H:MM");

/** A day that repeats every year (MonthDay): "07-01", up to the month's last day (29 February included). */
const monthDaySchema = z
  .string()
  .regex(
    /^((0[13578]|1[02])-(0[1-9]|[12]\d|3[01])|(0[469]|11)-(0[1-9]|[12]\d|30)|02-(0[1-9]|[12]\d))$/,
    "must be MM-DD",
  );

/** A yearly break (YearlyBreak), e.g. the summer holidays; it may wrap over New Year. */
export const yearlyBreakSchema = z.strictObject({ from: monthDaySchema, to: monthDaySchema });

/** A content id: ASCII kebab-case, as slug() makes it ("pout-na-vranov-2026"). */
export const kebabIdSchema = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "must be ASCII kebab-case");

/** A content field linking an uploaded file (isUpload()). */
export const uploadSchema = z.string().regex(UPLOAD, `must be a ${UPLOADS_PATH}… file`);

/** A YouTube video (YoutubeVideo). */
export const youtubeVideoSchema = z.strictObject({
  youtubeId: z.string().regex(/^[\w-]{11}$/, "must be a YouTube video id"),
  title: z.string().trim().min(1),
  /** Length in seconds. */
  seconds: z.int().positive(),
  thumbnail: uploadSchema,
});

/** A stored rev of a corrected upload (revSuffix()): 2 or more, left out for the first PDF. */
export const revSchema = z.int().min(2, "must be 2 or more (the first PDF has no rev)").optional();

/** Adds an issue at `path` + the index of each item whose key an earlier item already has ("… is listed twice"). */
export function refuseRepeats<T>(items: T[], key: (item: T) => string, path: PropertyKey[], ctx: z.RefinementCtx) {
  items.forEach((item, i) => {
    const value = key(item);
    if (items.slice(0, i).some((other) => key(other) === value)) {
      ctx.addIssue({ code: "custom", path: [...path, i], message: `${value} is listed twice` });
    }
  });
}

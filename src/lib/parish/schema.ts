import * as z from "zod";
import type { CouncilMeeting, NativePriest, ParishCouncil, SynodFile } from "@/content/types/parish";
import { refuseRepeats, uploadSchema } from "@/lib/shared/schema";

// The rules of the parish pages' content (Pastorační rada, Kněží – rodáci, Synoda), in one place: the loaders in
// src/content/loaders/ check src/content/parish-council.json, native-priests.json and synod.json with them when the
// site loads them. Whether a report's or a biography's links lead to staged uploads is the content tests' rule.

const text = z.string().trim().min(1);
/** An HTML text kept exactly as written (its whitespace is part of the page), with something in it. */
const html = z.string().refine((value) => value.trim() !== "", "must not be empty");

const parishCouncilSchema = z
  .strictObject({
    term: z.strictObject({ from: z.iso.date(), to: z.iso.date() }),
    members: z.array(text).min(1),
    email: text,
  })
  .superRefine(({ term, members }, ctx) => {
    if (term.to <= term.from) ctx.addIssue({ code: "custom", path: ["term"], message: "must end after it starts" });
    if (new Set(members).size !== members.length) {
      ctx.addIssue({ code: "custom", path: ["members"], message: "must name each member once" });
    }
  }) satisfies z.ZodType<ParishCouncil>;

const councilMeetingSchema = z.strictObject({ date: z.iso.date(), html }) satisfies z.ZodType<CouncilMeeting>;

export const parishCouncilFileSchema = z
  .strictObject({ council: parishCouncilSchema, meetings: z.array(councilMeetingSchema) })
  .superRefine(({ meetings }, ctx) => {
    meetings.forEach((meeting, i) => {
      if (i > 0 && meeting.date >= meetings[i - 1].date) {
        ctx.addIssue({
          code: "custom",
          path: ["meetings", i],
          message: `must be older than the meeting before it (${meetings[i - 1].date}): newest first, one a day`,
        });
      }
    });
  });

const nativePriestSchema = z.strictObject({
  name: text,
  born: text.optional(),
  ordained: text.optional(),
  died: text.optional(),
  note: text.optional(),
  html: html.optional(),
}) satisfies z.ZodType<NativePriest>;

export const nativePriestsFileSchema = z
  .strictObject({ priests: z.array(nativePriestSchema) })
  .superRefine(({ priests }, ctx) => refuseRepeats(priests, (p) => p.name, ["priests"], ctx));

const synodFileItemSchema = z.strictObject({ label: text, href: uploadSchema }) satisfies z.ZodType<SynodFile>;

export const synodFileSchema = z
  .strictObject({ files: z.array(synodFileItemSchema) })
  .superRefine(({ files }, ctx) => refuseRepeats(files, (f) => f.href, ["files"], ctx));

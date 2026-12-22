import * as z from "zod";
import type { ContactPerson, ReligiousEducation, SchoolTimetable } from "@/content/types/activities";
import { links } from "@/content/site";
import { refuseRepeats, uploadSchema } from "@/lib/shared/schema";

// The rules of Seznam aktivit, the group pages and Výuka náboženství, in one place: the loaders in
// src/content/loaders/ check src/content/activities.json, groups.json and religious-education.json with them when
// the site loads them. A link to a page of the site is stored as its key in `links` (site.ts) and resolved by the
// loader, so a renamed route changes in one place.

const text = z.string().trim().min(1);
const webUrl = z.url({ protocol: /^https?$/ });

/** A page of the site, by its key in `links`: "schola" for /aktivity/schola/. */
export const linkKeySchema = z.enum(Object.keys(links) as [keyof typeof links, ...(keyof typeof links)[]]);
export type LinkKey = z.infer<typeof linkKeySchema>;

export const contactPersonSchema = z.strictObject({
  name: text,
  role: text,
  phone: text.optional(),
  phoneNote: text.optional(),
  email: z.email().optional(),
}) satisfies z.ZodType<ContactPerson>;

const activitySchema = z.strictObject({
  name: text,
  when: text.optional(),
  contacts: text,
  href: linkKeySchema.optional(),
});

const activityGroupSchema = z
  .strictObject({
    id: text,
    title: text,
    color: z.enum(["green", "blue", "magenta"]),
    activities: z.array(activitySchema).min(1),
  })
  .superRefine(({ activities }, ctx) => refuseRepeats(activities, (a) => a.name, ["activities"], ctx));

export const activitiesFileSchema = z
  .strictObject({ groups: z.array(activityGroupSchema) })
  .superRefine(({ groups }, ctx) => refuseRepeats(groups, (g) => g.id, ["groups"], ctx));

/** An activity group as stored: each `href` a key of `links`. */
export type StoredActivityGroup = z.infer<typeof activityGroupSchema>;

/** The office's address (`contacts.street` in parish.json), after an optional text: "zkoušky na faře, ". */
// `before` keeps its trailing space ("zkoušky na faře, "): it is written right before the street.
const officeAddressSchema = z.strictObject({
  office: z.literal(true),
  before: z
    .string()
    .refine((value) => value.trim() !== "", "must not be empty")
    .optional(),
});

const groupPageSchema = z.strictObject({
  id: text,
  name: text,
  note: text,
  href: linkKeySchema,
  tagline: text,
  description: text.optional(),
  hero: z
    .strictObject({
      src: uploadSchema,
      alt: text,
      small: uploadSchema,
      poster: z.boolean().optional(),
      focusY: z.number().min(0).max(100).optional(),
    })
    .optional(),
  aboutTitle: text.optional(),
  about: z.array(text).min(1).optional(),
  when: z
    .array(z.strictObject({ label: text, text }))
    .min(1)
    .optional(),
  where: z.strictObject({ name: text, address: z.union([text, officeAddressSchema]).optional() }).optional(),
  contacts: z.array(contactPersonSchema).min(1).optional(),
  nextMeeting: z.strictObject({ calendarTitle: text }).optional(),
  steps: z
    .array(z.strictObject({ title: text, text }))
    .min(1)
    .optional(),
  /** How many photos are uploaded to skupiny/<id>/ (groupPhotos()). */
  photos: z.int().positive().optional(),
  videos: z
    .array(
      z.strictObject({
        youtubeId: z.string().regex(/^[\w-]{11}$/, "must be a YouTube video id"),
        title: text,
        seconds: z.int().positive(),
        thumbnail: uploadSchema,
      }),
    )
    .min(1)
    .optional(),
  channel: z.strictObject({ label: text, href: webUrl }).optional(),
  downloads: z
    .strictObject({
      title: text,
      intro: text.optional(),
      restricted: text.optional(),
      items: z.array(z.strictObject({ label: text, href: webUrl, note: text.optional() })).min(1),
    })
    .optional(),
  linkCard: z.strictObject({ title: text, text, href: webUrl }).optional(),
});

export const groupsFileSchema = z
  .strictObject({ groups: z.array(groupPageSchema) })
  .superRefine(({ groups }, ctx) => refuseRepeats(groups, (g) => g.id, ["groups"], ctx));

/** A group page as stored: `href` a key of `links`, `photos` a count, the office's address as a marker. */
export type StoredGroupPage = z.infer<typeof groupPageSchema>;

const schoolSchema = z.strictObject({
  id: text,
  name: text,
  rows: z
    .array(
      z.strictObject({
        grade: text,
        group: text.optional(),
        day: text,
        time: text,
        room: text,
        teacher: text,
      }),
    )
    .min(1),
}) satisfies z.ZodType<SchoolTimetable>;

const religiousEducationSchema = z
  .strictObject({
    schoolYear: z
      .string()
      .regex(/^\d{4}\/\d{4}$/, { error: "must be YYYY/YYYY", abort: true })
      .refine((year) => Number(year.slice(5)) === Number(year.slice(0, 4)) + 1, "must be two following years"),
    schools: z.array(schoolSchema).min(1),
    applicationForm: uploadSchema,
    rules: uploadSchema,
    contact: contactPersonSchema,
  })
  .superRefine(({ schools }, ctx) =>
    refuseRepeats(schools, (s) => s.id, ["schools"], ctx),
  ) satisfies z.ZodType<ReligiousEducation>;

export const religiousEducationFileSchema = z.strictObject({ religiousEducation: religiousEducationSchema });

import * as z from "zod";
import type { CampPage, CampQuote, NextCamp } from "@/content/types/camp";
import { contactPersonSchema } from "@/lib/activities/schema";
import { isCzechAccount } from "@/lib/shared/qr-payment";
import { clockSchema, refuseRepeats, uploadSchema } from "@/lib/shared/schema";

// The rules of the camp pages (Tábor), in one place: src/content/loaders/camp.ts checks src/content/camp.json with
// them when the site loads it. A team member's photo is stored as its slug and a year's cover as `true`; the loader
// builds their uploaded paths (src/lib/camp/photos.ts).

const text = z.string().trim().min(1);

const heroSchema = z.strictObject({
  src: uploadSchema,
  small: uploadSchema,
  alt: text,
  focusY: z.number().min(0).max(100).optional(),
});

const formSchema = z.url({ protocol: /^https$/, error: "must be the https:// address of the form" });

const registrationSchema = z.strictObject({
  opens: z.iso.date(),
  opensAt: clockSchema.optional(),
  closes: z.iso.date(),
  form: formSchema.optional(),
  waitingListForm: formSchema.optional(),
  freePlaces: z.int().min(0).optional(),
});

/** A step of the journey: "9:00", "Od fary v Kuřimi." */
const stepSchema = z.strictObject({ time: clockSchema, note: text });

/** The year's page (§29.7) as stored; its year and dates are the next camp's. A theme is refused: it is a secret. */
export const campPageSchema = z
  .strictObject({
    photo: heroSchema.optional(),
    place: z.strictObject({
      name: text,
      position: z.strictObject({ lat: z.number().min(-90).max(90), lon: z.number().min(-180).max(180) }).optional(),
    }),
    price: z.int().positive(),
    priceIncludes: text,
    capacity: z.int().positive(),
    transport: z.strictObject({ summary: text, note: text }),
    confirmationDays: z.int().positive(),
    registration: registrationSchema,
    payment: z.strictObject({
      account: z.string().refine(isCzechAccount, "must be a Czech account number (123456789/0800)"),
      due: z.iso.date(),
    }),
    documents: z.array(z.strictObject({ title: text, note: text, file: uploadSchema })).min(1),
    meeting: stepSchema.extend({ date: z.iso.date() }),
    departure: stepSchema,
    arrival: stepSchema,
    packing: z.strictObject({
      electronics: text,
      groups: z.array(z.strictObject({ title: text, items: z.array(text).min(1) })).min(1),
      list: uploadSchema.optional(),
    }),
    faq: z.array(z.strictObject({ question: text, answer: text })),
  })
  .superRefine((page, ctx) => {
    const { opens, closes, freePlaces } = page.registration;
    if (closes < opens) {
      ctx.addIssue({ code: "custom", path: ["registration", "closes"], message: "must not be before it opens" });
    }
    if (freePlaces !== undefined && freePlaces > page.capacity) {
      ctx.addIssue({ code: "custom", path: ["registration", "freePlaces"], message: "must not exceed the capacity" });
    }
    refuseRepeats(page.faq, (item) => item.question, ["faq"], ctx);
    refuseRepeats(page.documents, (item) => item.title, ["documents"], ctx);
  }) satisfies z.ZodType<Omit<CampPage, "year" | "href" | "start" | "end">>;

const nextCampSchema = z
  .strictObject({
    year: z.int(),
    start: z.iso.date().optional(),
    end: z.iso.date().optional(),
    applications: text,
    /** The content of the year's page; the page and every link to it exist only with it. */
    page: campPageSchema.optional(),
  })
  .superRefine((next, ctx) => {
    if (Boolean(next.start) !== Boolean(next.end)) {
      ctx.addIssue({ code: "custom", path: [], message: "must have both dates or neither" });
    }
    if (!next.page) return;
    if (!next.start) {
      ctx.addIssue({ code: "custom", path: ["page"], message: "needs the camp's dates (start and end)" });
    } else if (next.page.registration.closes >= next.start || next.page.meeting.date >= next.start) {
      ctx.addIssue({
        code: "custom",
        path: ["page"],
        message: "must have the end of the registration and the meeting before the camp starts",
      });
    }
  }) satisfies z.ZodType<Omit<NextCamp, "href">>;

const quoteSchema = z.strictObject({ name: text, text }) satisfies z.ZodType<CampQuote>;

const memberSchema = z.strictObject({
  // First names only, many are minors: "Honza", "Kuba D.", never a surname.
  name: text.refine((name) => !/\s\p{L}{2,}/u.test(name), "must be a first name only (an initial may follow)"),
  age: z.int().positive().optional(),
  role: z.enum(["Hlavní vedoucí", "Zdravotnice", "Zdravotník", "Vedoucí", "Praktikant", "Praktikantka"]),
  bio: text,
  /** The slug of the uploaded photo (teamPhoto()), published only with consent. */
  photo: z
    .string()
    .regex(/^[a-z0-9-]+$/, "must be the photo's slug")
    .optional(),
});

const teamSchema = z.strictObject({
  year: z.int(),
  members: z.array(memberSchema).superRefine((members, ctx) => refuseRepeats(members, (m) => m.name, [], ctx)),
});

const contactsSchema = z.strictObject({
  // Each one is reached by phone and e-mail.
  people: z.array(
    contactPersonSchema.extend({
      phone: z.string().regex(/^\d{3} \d{3} \d{3}$/, "must be 123 456 789"),
      email: z.email(),
    }),
  ),
  duringCamp: text,
});

const yearSchema = z
  .strictObject({
    year: z.int(),
    theme: text.optional(),
    start: z.iso.date(),
    end: z.iso.date(),
    place: text,
    album: z
      .string()
      .regex(/^https:\/\/eu\.zonerama\.com\/FarnostKurim\/Album\/\d+$/, "must be an album of the parish on Zonerama")
      .optional(),
    /** Whether the year's cover is uploaded (yearCover()). */
    cover: z.literal(true).optional(),
  })
  .superRefine((year, ctx) => {
    if (year.end < year.start || !year.start.startsWith(`${year.year}-`)) {
      ctx.addIssue({ code: "custom", path: [], message: `must start in ${year.year} and end after it starts` });
    }
  });

export const campFileSchema = z
  .strictObject({
    hero: heroSchema,
    next: nextCampSchema,
    quotes: z.array(quoteSchema).superRefine((quotes, ctx) => refuseRepeats(quotes, (q) => q.name, [], ctx)),
    team: teamSchema,
    contacts: contactsSchema,
    years: z.array(yearSchema).min(1),
  })
  .superRefine(({ next, years }, ctx) => {
    years.forEach((year, i) => {
      if (i > 0 && year.year >= years[i - 1].year) {
        ctx.addIssue({
          code: "custom",
          path: ["years", i],
          message: "must be older than the year before it: newest first",
        });
      }
    });
    if (next.year <= years[0].year) {
      ctx.addIssue({ code: "custom", path: ["next", "year"], message: `must come after ${years[0].year}` });
    }
  });

/** The camp's file as stored: photos as slugs, covers as `true`. */
export type StoredCamp = z.infer<typeof campFileSchema>;

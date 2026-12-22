import * as z from "zod";
import type { OfficeHours } from "@/content/types/contacts";
import type { CarouselSlide } from "@/content/types/home";
import { clockMinutes } from "@/lib/shared/clock";
import { clockSchema, kebabIdSchema, refuseRepeats, yearlyBreakSchema } from "@/lib/shared/schema";

// The rules of the parish's site-wide data, in one place: src/content/loaders/parish.ts checks src/content/parish.json
// with them when the site loads it. Whether the office's venue and the carousel's photos exist is the loader's test.

const text = z.string().trim().min(1);
const httpsUrl = z.url({ protocol: /^https$/ });

const parishSchema = z.strictObject({
  name: text,
  villages: z.array(z.strictObject({ name: text, href: httpsUrl, description: text })).min(1),
  bankAccount: z.string().regex(/^(\d{1,6}-)?\d{2,10}\/\d{4}$/, 'must be "123456789/0300"'),
  ico: z.string().regex(/^\d{8}$/, "must be 8 digits"),
});

const officeHoursSchema = z
  .strictObject({
    weekday: z.int().min(0).max(6),
    from: clockSchema,
    to: clockSchema,
    note: text.optional(),
    closed: yearlyBreakSchema.optional(),
  })
  // A bad time compares as NaN: only clockSchema reports it.
  .refine(({ from, to }) => !(clockMinutes(to) <= clockMinutes(from)), {
    path: ["to"],
    error: "must end after it starts",
  }) satisfies z.ZodType<OfficeHours>;

const contactsSchema = z.strictObject({
  street: text,
  postalCode: z.string().regex(/^\d{3} \d{2}$/, 'must be "123 45"'),
  town: text,
  venue: kebabIdSchema,
  mapEmbed: z.string().regex(/^https:\/\/mapy\.com\/\S+$/, "must be a https://mapy.com/ address"),
  phone: z.string().regex(/^\d{3} \d{3} \d{3}$/, 'must be "123 456 789"'),
  email: z.email(),
  officeHours: z.array(officeHoursSchema),
  officeHoursOther: text,
});

const socialLinkSchema = z.strictObject({
  /** Kontakty has an icon for each of these. */
  label: z.enum(["Facebook", "Instagram", "Linktree"]),
  href: httpsUrl,
});

const carouselSlideSchema = z.strictObject({
  file: z.string().regex(/^[\w-]+\.webp$/, "must be the name of a .webp file"),
  alt: text,
}) satisfies z.ZodType<CarouselSlide>;

/** The whole of src/content/parish.json. */
export const parishFileSchema = z.strictObject({
  parish: parishSchema,
  contacts: contactsSchema,
  priest: z.strictObject({ name: text, role: text }),
  socialLinks: z.array(socialLinkSchema).superRefine((links, ctx) => refuseRepeats(links, (l) => l.label, [], ctx)),
  webmaster: z.strictObject({ name: text, email: z.email() }),
  carouselSlides: z
    .array(carouselSlideSchema)
    .min(1)
    .superRefine((slides, ctx) => refuseRepeats(slides, (s) => s.file, [], ctx)),
});

export type Parish = z.infer<typeof parishSchema>;
export type Contacts = z.infer<typeof contactsSchema>;
export type SocialLink = z.infer<typeof socialLinkSchema>;

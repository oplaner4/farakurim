import * as z from "zod";
import type { NativityAlbum } from "@/content/types/nativity";
import { clockMinutes } from "@/lib/shared/clock";
import { clockSchema, kebabIdSchema, refuseRepeats, uploadSchema, youtubeVideoSchema } from "@/lib/shared/schema";
import { UPLOADS_PATH } from "@/lib/shared/uploads";
import { isReelUrl } from "./videos";

// The rules of Betlémy, in one place: src/content/loaders/nativity.ts checks src/content/nativity.json with them when
// the site loads it. A season's photos are stored by their name in betlemy/<year>/ ("novinka", "soutez-1"; with the
// alt text where the page shows one), its album photos as their count; the loader builds their uploaded paths
// (src/lib/nativity/photos.ts). Whether a season's venue exists is the venue list's test.

const text = z.string().trim().min(1);
/** The first exhibition was in 2020, its 1st edition. */
const FIRST_YEAR = 2019;

/** A photo of the season by its name in betlemy/<year>/: "foto-3" for foto-3-800.webp and foto-3-1600.webp. */
const photoNameSchema = z.string().regex(/^[a-z0-9-]+$/, "must be the photo's name in betlemy/<year>/ (foto-3)");
const namedPhotoSchema = z.strictObject({ name: photoNameSchema, alt: text });

const timesSchema = z
  .strictObject({ from: clockSchema, to: clockSchema })
  .refine(({ from, to }) => clockMinutes(to) > clockMinutes(from), "must end after it starts");

const openingDaySchema = z.strictObject({
  date: z.iso.date(),
  from: clockSchema,
  to: clockSchema,
  note: text.optional(),
});

const schoolVisitSchema = z.strictObject({
  date: z.iso.date(),
  schools: timesSchema.optional(),
  nurseries: timesSchema.optional(),
});

const placeSchema = z.strictObject({
  name: text,
  address: text,
  notes: z.array(text),
  color: z.enum(["blue", "green"]),
  accessible: z.boolean().optional(),
});

const noveltySchema = z.strictObject({
  title: text,
  text,
  where: text.optional(),
  photo: namedPhotoSchema.optional(),
  author: z.strictObject({ name: text, place: text, bio: text }),
});

const exhibitorSchema = z.strictObject({
  name: text,
  place: text.optional(),
  tag: text,
  teaser: text,
  text: z.array(text).min(1).optional(),
  photo: photoNameSchema.optional(),
});

const videoSchema = z.strictObject({
  title: text,
  url: z.string().refine(isReelUrl, "must be a clean reel URL: https://www.instagram.com/reel/<id>/"),
  poster: uploadSchema.optional(),
});

const contestSchema = z
  .strictObject({
    entrants: text,
    from: text,
    candidates: z
      .array(z.strictObject({ number: z.int(), className: text, school: text, photo: photoNameSchema.optional() }))
      .min(1)
      .refine((candidates) => candidates.every((c, i) => c.number === i + 1), "must be numbered 1, 2, 3 … in order"),
    summary: text.optional(),
    results: z.array(z.strictObject({ number: z.int(), votes: z.int().nonnegative() })).optional(),
  })
  .superRefine(({ candidates, results }, ctx) => {
    if (!results) return;
    const numbers = results.map((r) => r.number);
    const podium =
      results.length === 3 &&
      new Set(numbers).size === 3 &&
      numbers.every((n) => candidates.some((c) => c.number === n)) &&
      results.every((r, i) => i === 0 || results[i - 1].votes >= r.votes);
    if (!podium) {
      ctx.addIssue({
        code: "custom",
        path: ["results"],
        message: "must be three candidates' numbers, by votes from the most",
      });
    }
  });

const sharedSceneSchema = z
  .strictObject({
    since: z.int(),
    maxHeight: text,
    from: z.iso.date(),
    to: z.iso.date(),
    where: text,
    phone: z.string().regex(/^\d{3} \d{3} \d{3}$/, "must be 123 456 789"),
  })
  .refine(({ from, to }) => from <= to, "must end after it starts");

const seasonSchema = z
  .strictObject({
    year: z.int(),
    edition: z.int(),
    openingDays: z.array(openingDaySchema).min(1),
    hoursNote: text.optional(),
    schoolVisits: z.array(schoolVisitSchema).optional(),
    places: z.array(placeSchema).min(1),
    planUrl: uploadSchema,
    planImage: uploadSchema.optional(),
    venue: kebabIdSchema,
    novelty: noveltySchema.optional(),
    exhibitors: z
      .array(exhibitorSchema)
      .superRefine((exhibitors, ctx) => refuseRepeats(exhibitors, (e) => e.name, [], ctx))
      .optional(),
    exhibitorsTotal: text.optional(),
    highlights: z.array(z.strictObject({ title: text, text, count: text.optional() })),
    report: youtubeVideoSchema.optional(),
    videos: z
      .array(videoSchema)
      .superRefine((videos, ctx) => refuseRepeats(videos, (v) => v.url, [], ctx))
      .optional(),
    contest: contestSchema.optional(),
    sharedScene: sharedSceneSchema,
    walk: z.strictObject({ stops: z.int().positive(), note: text.optional(), schedule: text.optional() }).optional(),
    intentionsMass: z.strictObject({ date: z.iso.date(), time: clockSchema }).optional(),
    prayerPlace: z.strictObject({ photo: namedPhotoSchema, quote: text.optional() }).optional(),
    photo: namedPhotoSchema.optional(),
    /** How many album photos are uploaded as foto-1 to foto-<count> (seasonPhotos()). */
    photos: z.int().positive().optional(),
  })
  .superRefine((season, ctx) => {
    const { year } = season;
    const issue = (path: PropertyKey[], message: string) => ctx.addIssue({ code: "custom", path, message });
    if (season.edition !== year - FIRST_YEAR) issue(["edition"], `must be ${year - FIRST_YEAR} for ${year}`);
    // Open in December and January after the season's 1. 11., each day closing after it opens, in date order.
    season.openingDays.forEach((day, i) => {
      const inSeason = day.date.startsWith(`${year}-12-`) || day.date.startsWith(`${year + 1}-01-`);
      if (!inSeason || clockMinutes(day.to) <= clockMinutes(day.from)) {
        issue(["openingDays", i], `must be in December ${year} or January ${year + 1}, closing after it opens`);
      }
    });
    if (season.openingDays.some((day, i) => i > 0 && day.date <= season.openingDays[i - 1].date)) {
      issue(["openingDays"], "must be in date order");
    }
    const visits = season.schoolVisits ?? [];
    visits.forEach((visit, i) => {
      if (!visit.date.startsWith(`${year}-12-`) || !(visit.schools || visit.nurseries)) {
        issue(["schoolVisits", i], `must be in December ${year}, with the schools' or the nurseries' times`);
      }
    });
    if (visits.some((visit, i) => i > 0 && visit.date <= visits[i - 1].date)) {
      issue(["schoolVisits"], "must be in date order");
    }
    if (season.report && !season.report.thumbnail.startsWith(`${UPLOADS_PATH}betlemy/${year}/`)) {
      issue(["report", "thumbnail"], `must be uploaded to betlemy/${year}/`);
    }
    // A video's poster is the season's own still.
    (season.videos ?? []).forEach((video, i) => {
      if (video.poster && !video.poster.startsWith(`${UPLOADS_PATH}betlemy/${year}/`)) {
        issue(["videos", i, "poster"], `must be uploaded to betlemy/${year}/`);
      }
    });
  });

const albumSchema = z.strictObject({
  year: z.int(),
  url: z
    .string()
    .regex(/^https:\/\/eu\.zonerama\.com\/FarnostKurim\/Album\/\d+$/, "must be an album of the parish on Zonerama"),
}) satisfies z.ZodType<NativityAlbum>;

const newestFirst = <T extends { year: number }>(list: T[]) =>
  list.every((item, i) => i === 0 || list[i - 1].year > item.year);

export const nativityFileSchema = z.strictObject({
  seasons: z.array(seasonSchema).superRefine((seasons, ctx) => {
    seasons.forEach((season, i) => {
      if (i > 0 && season.year >= seasons[i - 1].year) {
        ctx.addIssue({ code: "custom", path: [i], message: "must be older than the season before it: newest first" });
      }
    });
  }),
  albums: z.array(albumSchema).refine(newestFirst, "must be newest first"),
  oldSiteContestResults: z
    .array(z.strictObject({ year: z.int(), url: z.url({ protocol: /^https$/ }) }))
    .refine(newestFirst, "must be newest first"),
});

/** The nativity file as stored: photos by name, the album photos as a count. */
export type StoredNativity = z.infer<typeof nativityFileSchema>;

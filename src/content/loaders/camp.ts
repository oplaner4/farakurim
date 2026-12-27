import type { CampContacts, CampPage, CampQuote, CampTeam, CampYear, NextCamp } from "@/content/types/camp";
import data from "@/content/camp.json";
import samplePage from "@/content/camp-page.sample.json";
import { campPageHref } from "@/lib/camp/page";
import { teamPhoto, yearCover } from "@/lib/camp/photos";
import { campFileSchema } from "@/lib/camp/schema";
import { parseOrThrow } from "@/lib/shared/parse";

/*
 * Tábor (design/DESIGN.md §29), src/content/camp.json: the texts, the team, the contacts and the past years from the
 * old site's pages (farni_tabor/informace, vedouci, kontakt and the year pages). The team's photos are the old site's,
 * cropped to 4:5 and uploaded to tabor/vedouci/ (stored as their slug); each year's cover is a photo the parish chose,
 * uploaded to tabor/rocniky/<year>.webp, the original resized to 800 px wide as WebP (stored as `"cover": true`).
 * Checked on import, so a broken file fails the build naming the field.
 */

/*
 * CAMP_PREVIEW=1 (never in a release, src/lib/shared/build-env.ts) shows the year's page with the design's sample
 * content while camp.json has none.
 */
const preview = process.env.CAMP_PREVIEW === "1" && !("page" in data.next);
const parsed = preview
  ? parseOrThrow(campFileSchema, { ...data, next: samplePage }, "src/content/camp-page.sample.json")
  : parseOrThrow(campFileSchema, data, "src/content/camp.json");

/** The wide photo of O táboru (§29.2, 1), the old page's photo; `focusY` keeps the group in the wide box. */
export const campHero = parsed.hero;

const { page, ...next } = parsed.next;

/** The page of the next camp (§29.7), once camp.json has its content (`next.page`); until then nothing leads to it. */
export const campPage: CampPage | undefined =
  page && next.start && next.end
    ? { ...page, year: next.year, href: campPageHref(next.year), start: next.start, end: next.end }
    : undefined;

export const nextCamp: NextCamp = { ...next, href: campPage?.href };

export const campQuotes: CampQuote[] = parsed.quotes;

export const campTeam: CampTeam = {
  ...parsed.team,
  members: parsed.team.members.map(({ photo, ...member }) => (photo ? { ...member, photo: teamPhoto(photo) } : member)),
};

export const campContacts: CampContacts = parsed.contacts;

/** Newest first. The themes the old pages did not name are left out. */
export const campYears: CampYear[] = parsed.years.map(({ cover, ...year }) =>
  cover ? { ...year, cover: yearCover(year.year) } : year,
);

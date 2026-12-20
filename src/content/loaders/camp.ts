import type { CampContacts, CampQuote, CampTeam, CampYear, NextCamp } from "@/content/types/camp";
import data from "@/content/camp.json";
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

const parsed = parseOrThrow(campFileSchema, data, "src/content/camp.json");

/** The wide photo of O táboru (§29.2, 1), the old page's photo; `focusY` keeps the group in the wide box. */
export const campHero = parsed.hero;

export const nextCamp: NextCamp = parsed.next;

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

import type { NativityAlbum, NativityPhoto, NativitySeason } from "@/content/types/nativity";
import data from "@/content/nativity.json";
import { seasonPhoto, seasonPhotos } from "@/lib/nativity/photos";
import { nativityFileSchema } from "@/lib/nativity/schema";
import { parseOrThrow } from "@/lib/shared/parse";

/*
 * Betlémy (design/DESIGN.md §30), src/content/nativity.json: the exhibition seasons, newest first. A season's page
 * takes over on 1. 11. of its year and shows the finished season until the next one starts. 2025 comes from the old
 * site's pages (Výstava, Putování, the 2025 results and their photos, its photos from the year's album). 2026 takes the
 * 2025 texts with the dates moved, which the parish has confirmed; its novelty, exhibitors and videos are new (design
 * §30.2): the novelty and the exhibitors from the parish's texts and photos (their own words lightly edited, as in the
 * design handoff), the videos' titles shortened from the parish's descriptions. A season leaves out the contest and
 * the walk (and their blocks) until they are known; without the intentions mass "Místo pro modlitbu" says its date
 * "upřesníme". A released upload is never replaced, so each version of a season's plan gets a new file name. The 2025
 * contest's ballot numbers were not published: its candidates are the podium only, numbered by place. Photos are
 * stored by their name in betlemy/<year>/ and the album photos as their count. Checked on import, so a broken file
 * fails the build naming the field.
 */

const parsed = parseOrThrow(nativityFileSchema, data, "src/content/nativity.json");

/** `item` with its stored `photo` (a name, or a name and an alt text) replaced by the photo `build` makes of it. */
function withPhoto<T extends { photo?: P }, P, Q>(item: T, build: (photo: P) => Q): Omit<T, "photo"> & { photo?: Q } {
  const { photo, ...rest } = item;
  return photo === undefined ? rest : { ...rest, photo: build(photo) };
}

export const nativitySeasons: NativitySeason[] = parsed.seasons.map((stored) => {
  const { year } = stored;
  const named = ({ name, alt }: { name: string; alt: string }): NativityPhoto => ({ ...seasonPhoto(year, name), alt });
  const byName = (name: string) => seasonPhoto(year, name);
  const { photos, novelty, prayerPlace, exhibitors, contest, ...season } = withPhoto(stored, named);
  return {
    ...season,
    ...(novelty && { novelty: withPhoto(novelty, named) }),
    ...(exhibitors && { exhibitors: exhibitors.map((e) => withPhoto(e, byName)) }),
    ...(contest && { contest: { ...contest, candidates: contest.candidates.map((c) => withPhoto(c, byName)) } }),
    ...(prayerPlace && { prayerPlace: { ...prayerPlace, photo: named(prayerPlace.photo) } }),
    ...(photos && { photos: seasonPhotos(year, photos) }),
  };
});

/**
 * The exhibitions' Zonerama albums, newest first: the year pills of "Z minulých ročníků", and the season's own album
 * after its exhibition ("Celé album výstavy").
 */
export const nativityAlbums: NativityAlbum[] = parsed.albums;

/** The contest results that stay on the old site (public/.htaccess redirects their old URLs there), newest first. */
export const oldSiteContestResults = parsed.oldSiteContestResults;

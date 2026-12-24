// What a content change may not change in a file that is only partly its to change: the Petrklíč issues (their PDFs
// and notes go through parish-correct-petrklic), in the gallery everything but the albums' titles, in the parish data
// the carousel's photos and the office's address, and in the venue list a venue's id and municipality, its aliases and
// the parish office's address.

import { isDeepStrictEqual } from "node:util";
import { contacts } from "@/content/loaders/parish";
import { venueFileSchema } from "@/lib/venues/schema";
import { venueListEditProblem } from "../venues/changes";

type Json = Record<string, unknown> | undefined;
const asRecord = (value: unknown): Json => (value && typeof value === "object" ? (value as Json) : undefined);

/** The parish office's address and its map: the venue list holds the address too, and a test keeps the two equal. */
const OFFICE_ADDRESS = ["street", "postalCode", "town", "venue", "mapEmbed"];

const ISSUES = "it changes the Petrklíč issues, which a content change may not (parish-correct-petrklic)";
const GALLERY = "it changes the gallery beyond the albums' titles";
const CAROUSEL = "it changes the carousel beyond the photos' descriptions";
const OFFICE = "it changes the parish office's address, which the venue list holds too";

/** What to do instead, by the problem `frozenProblem` gives. */
const STEPS: Readonly<Record<string, string>> = {
  [ISSUES]: "leave `issues` as they are; an issue is corrected with parish-correct-petrklic",
  [GALLERY]: "change only a `title`; a new album is added with parish-create-album",
  [CAROUSEL]: "change only an `alt`; the maintainer changes the photos",
  [OFFICE]: "leave the address and its map as they are; the maintainer changes both files",
};

/** The steps that resolve `problem`; none for one without a step of its own. */
export const frozenSteps = (problem: string): string[] => (Object.hasOwn(STEPS, problem) ? [STEPS[problem]] : []);

function parishProblem(was: Json, now: Json): string | undefined {
  const photos = (record: Json) =>
    Array.isArray(record?.carouselSlides) ? record.carouselSlides.map((slide) => asRecord(slide)?.file) : undefined;
  if (!isDeepStrictEqual(photos(was), photos(now))) return CAROUSEL;
  const [office, edited] = [asRecord(was?.contacts), asRecord(now?.contacts)];
  return OFFICE_ADDRESS.every((field) => office?.[field] === edited?.[field]) ? undefined : OFFICE;
}

/** `file` is the name under src/content/; `before` and `after` the parsed JSON. Why `after` may not stand, if so. */
export function frozenProblem(file: string, before: unknown, after: unknown): string | undefined {
  const [was, now] = [asRecord(before), asRecord(after)];
  if (file === "petrklic.json") {
    return isDeepStrictEqual(was?.issues, now?.issues) ? undefined : ISSUES;
  }
  if (file === "gallery.json") {
    const albums = (record: Json) =>
      Array.isArray(record?.albums)
        ? record.albums.map((album) => ({ ...asRecord(album), title: undefined }))
        : undefined;
    return was?.profileUrl === now?.profileUrl && isDeepStrictEqual(albums(was), albums(now)) ? undefined : GALLERY;
  }
  if (file === "parish.json") return parishProblem(was, now);
  if (file === "venues.json") {
    const [old, edited] = [venueFileSchema.safeParse(before), venueFileSchema.safeParse(after)];
    if (!old.success || !edited.success) return "the venue list breaks its rules";
    return venueListEditProblem(old.data.venues, edited.data.venues, contacts.venue);
  }
  return undefined;
}

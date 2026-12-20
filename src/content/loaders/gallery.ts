import type { Album } from "@/content/types/gallery";
import { galleryFileSchema } from "@/lib/gallery/schema";
import { parseOrThrow } from "@/lib/shared/parse";
import data from "@/content/gallery.json";

// The Zonerama profile and the Fotogalerie albums (src/content/gallery.json, written by `pnpm add-album`, parish-create-album skill):
// Zonerama albums, newest first, the photos linked from Zonerama. Checked on import, so a broken file fails the build
// naming the field.

const parsed = parseOrThrow(galleryFileSchema, data, "src/content/gallery.json");

/** The parish's profile on Zonerama, with the older albums. */
export const GALLERY_URL = parsed.profileUrl;

/** Newest first. */
export const albums: Album[] = parsed.albums;

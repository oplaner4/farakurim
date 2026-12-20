import type { AlbumPhoto } from "@/content/types/gallery";
import { UPLOADS_PATH } from "@/lib/shared/uploads";

// A season's photos are uploaded to betlemy/<year>/ in two widths, <name>-800.webp and <name>-1600.webp; the content
// stores only the name ("novinka", "soutez-1") and, for the album photos shown after the exhibition, their count.

/** A photo of the season `year` by its name: "foto-3" → its 800 and 1600 px files. */
export const seasonPhoto = (year: number, name: string): AlbumPhoto => ({
  small: `${UPLOADS_PATH}betlemy/${year}/${name}-800.webp`,
  large: `${UPLOADS_PATH}betlemy/${year}/${name}-1600.webp`,
});

/** The season's album photos foto-1 to foto-<count>. */
export const seasonPhotos = (year: number, count: number): AlbumPhoto[] =>
  Array.from({ length: count }, (_, i) => seasonPhoto(year, `foto-${i + 1}`));

import type { AlbumPhoto } from "@/content/types/gallery";
import { UPLOADS_PATH } from "@/lib/shared/uploads";

// The camp's uploaded photos: the team's under tabor/vedouci/ (4:5, <slug>.webp and its preview <slug>-nahled.webp,
// the old site's photos), each year's cover under tabor/rocniky/<year>.webp (a photo the parish chose, 800 px wide).

/** A team member's photo by its slug ("honza"). */
export const teamPhoto = (slug: string): AlbumPhoto => ({
  small: `${UPLOADS_PATH}tabor/vedouci/${slug}-nahled.webp`,
  large: `${UPLOADS_PATH}tabor/vedouci/${slug}.webp`,
});

/** A camp year's cover. */
export const yearCover = (year: number) => `${UPLOADS_PATH}tabor/rocniky/${year}.webp`;

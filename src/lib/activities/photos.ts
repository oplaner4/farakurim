import type { AlbumPhoto } from "@/content/types/gallery";
import { UPLOADS_PATH } from "@/lib/shared/uploads";

// The group pages' photos are uploaded to skupiny/<group id>/ as foto-<n>.webp (up to 1600 px) and its square
// foto-<n>-nahled.webp (480 px), numbered from 1; the content stores only how many there are.

/** The first `count` uploaded photos of the group `id`. */
export const groupPhotos = (id: string, count: number): AlbumPhoto[] =>
  Array.from({ length: count }, (_, i) => ({
    small: `${UPLOADS_PATH}skupiny/${id}/foto-${i + 1}-nahled.webp`,
    large: `${UPLOADS_PATH}skupiny/${id}/foto-${i + 1}.webp`,
  }));

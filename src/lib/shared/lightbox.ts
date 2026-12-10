import { fileType } from "./czech";
import { IMAGE_EXTENSIONS } from "./uploads";

// The photo and poster lightbox (design/DESIGN.md §21).

/** Zoom stops of the poster toolbar: "Celý" (fit to the screen), then 150, 200 and 300 %. */
export const ZOOM_STEPS = [1, 1.5, 2, 3] as const;

/** The poster zoom label: "Celý" at the fitted size, else "150 %" (wheel and pinch zoom give any value). */
export const zoomLabel = (zoom: number) => (zoom < 1.01 ? "Celý" : `${Math.round(zoom * 100)} %`);

/** The next zoom stop above (`+1`) or below (`-1`) the current zoom, clamped to the first and last stop. */
export function zoomStep(zoom: number, direction: 1 | -1): number {
  if (direction === 1) return ZOOM_STEPS.find((z) => z > zoom + 0.01) ?? ZOOM_STEPS[ZOOM_STEPS.length - 1];
  return ZOOM_STEPS.findLast((z) => z < zoom - 0.01) ?? ZOOM_STEPS[0];
}

/** An image opens in the lightbox; anything else (a PDF) opens in the browser. */
export const isImageFile = (file: string) => IMAGE_EXTENSIONS.includes(`.${fileType(file).toLowerCase()}`);

/**
 * First index of the thumbnail strip: `size` thumbnails centred on `index` (0-based), shifted to stay inside
 * the album.
 */
export const thumbStart = (index: number, count: number, size: number) =>
  Math.max(0, Math.min(count - size, index - Math.floor(size / 2)));

/** Hash of the N-th item (1-based) of a page's lightbox: "#foto-3", "#video-2". */
const itemHash = (prefix: string, n: number) => `#${prefix}-${n}`;

/** The item (0-based) a hash with `prefix` opens, or `null` when it is not one of the `count` items. */
function itemFromHash(prefix: string, hash: string, count: number): number | null {
  const match = new RegExp(`^#${prefix}-(\\d+)$`).exec(hash);
  const n = match ? Number(match[1]) : 0;
  return n >= 1 && n <= count ? n - 1 : null;
}

/**
 * Hash of the N-th photo (1-based) open in a page's photo lightbox: "#foto-3". A page with more than one set of
 * photos (Betlémy) gives the other sets their own `prefix`: "#soutez-3".
 */
export const photoHash = (n: number, prefix = "foto") => itemHash(prefix, n);

/** The photo (0-based) a hash opens in the set with `prefix`, or `null` when it is not one of the `count` photos. */
export const photoFromHash = (hash: string, count: number, prefix = "foto") => itemFromHash(prefix, hash, count);

/** Hash of the N-th video (1-based) open in the video lightbox (Betlémy ve videu, §30.2): "#video-2". */
export const videoHash = (n: number) => itemHash("video", n);

/** The video (0-based) a hash opens, or `null` when it is not one of the `count` videos. */
export const videoFromHash = (hash: string, count: number) => itemFromHash("video", hash, count);

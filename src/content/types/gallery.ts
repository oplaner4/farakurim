import type { IsoDate } from "./shared";

// Fotogalerie (gallery.json): the parish's Zonerama albums, their photos uploaded to fotogalerie/<id>/.

/**
 * One uploaded photo in two sizes (design/DESIGN.md §19.2). An album's photo is uploaded in four widths
 * (`albumPhoto()`, `albumSrcSet()` in src/lib/gallery/albums.ts), and these are its 800 and 1600 px files.
 */
export type AlbumPhoto = {
  /** Thumbnail for the album strips, the "Další alba" rows and the lightbox thumbnails. */
  small: string;
  /** Larger size (about 1600 px) for the homepage carousel and the lightbox. */
  large: string;
};

/**
 * Photos the lightbox shows (design/DESIGN.md §21.2): an album, or the photos of a group page, which have no date
 * and no album on Zonerama.
 */
export type PhotoSet = {
  title: string;
  date?: IsoDate;
  /** The album on Zonerama ("Album na Zonerama" in the lightbox). */
  href?: string;
  photoCount: number;
  /** Omitted when the album has no photo URLs yet: the strips then show `photoCount` designed placeholders. */
  photos?: AlbumPhoto[];
};

/** A Zonerama album (design/DESIGN.md §19.2). The alt text of a photo is "<title>, fotografie N". */
export type Album = PhotoSet & {
  id: string;
  date: IsoDate;
  /** The album on Zonerama ("Otevřít album"). */
  href: string;
};

/** src/content/gallery.json: the parish's Zonerama profile and the albums the site keeps, newest first. */
export type GalleryFile = {
  /** The parish's profile on Zonerama, with the older albums. */
  profileUrl: string;
  albums: Album[];
};

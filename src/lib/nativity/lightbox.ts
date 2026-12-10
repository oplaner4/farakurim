import type { AlbumPhoto } from "@/content/types/gallery";
import type {
  NativityContestCandidate,
  NativityExhibitor,
  NativityNovelty,
  NativitySeason,
} from "@/content/types/nativity";

// Betlémy's two extra photo lightboxes (design/DESIGN.md §21, §30.2): the contest entries and the nativity scenes of
// "Co uvidíte" (the novelty, then the exhibitors'), each its own set beside the exhibition photos (`#foto-N`).

/** Hash prefix of the contest entries' lightbox: "#soutez-3". */
export const CONTEST_PHOTOS = "soutez";

/** Hash prefix of the exhibitors' lightbox, the novelty first: "#betlemar-2". */
export const EXHIBITOR_PHOTOS = "betlemar";

/** The items that have a photo, in their order: the lightbox's set. */
export const withPhoto = <T extends { photo?: AlbumPhoto }>(items: readonly T[]) =>
  items.filter((item): item is T & { photo: AlbumPhoto } => !!item.photo);

/** The photo's place (1-based) in its lightbox, or 0 without a photo. */
export const photoNumber = <T extends { photo?: AlbumPhoto }>(items: readonly T[], item: T) =>
  withPhoto(items).indexOf(item as T & { photo: AlbumPhoto }) + 1;

/** A contest entry's alt text: "Soutěžní betlém č. 3: 3.A, ZŠ Jungmannova". */
export const candidateAlt = (c: NativityContestCandidate) =>
  `Soutěžní betlém č. ${c.number}: ${c.className}, ${c.school}`;

/** What the lightbox says about a contest entry. */
export const candidateLabel = (c: NativityContestCandidate) => ({
  title: `Betlém č. ${c.number}`,
  caption: `Betlém č. ${c.number} · ${c.className} · ${c.school}`,
  short: `č. ${c.number} · ${c.className}`,
});

/** An exhibitor's name as on the card: "Bohumil Dušek z Prahy". */
const exhibitorName = (e: NativityExhibitor) => (e.place ? `${e.name} ${e.place}` : e.name);

/** What the lightbox says about an exhibitor's nativity scene. */
export const exhibitorLabel = (e: NativityExhibitor) => ({
  title: exhibitorName(e),
  caption: `${exhibitorName(e)} · ${e.tag}`,
  short: e.tag,
});

/** What the lightbox says about the novelty: "Malovaný betlém br. Milana Dolečka · Novinka roku". */
export const noveltyLabel = (n: NativityNovelty) => ({
  title: n.title,
  caption: `${n.title} · Novinka roku`,
  short: "Novinka roku",
});

type Scenes = Pick<NativitySeason, "novelty" | "exhibitors">;

/** The exhibitors' lightbox: the novelty (with a photo) first, then the exhibitors with a photo, in their order. */
export function exhibitorPhotoSet({ novelty, exhibitors = [] }: Scenes) {
  const first = novelty?.photo ? [{ photo: novelty.photo, label: noveltyLabel(novelty) }] : [];
  return [...first, ...withPhoto(exhibitors).map((e) => ({ photo: e.photo, label: exhibitorLabel(e) }))];
}

/** An exhibitor's photo's place (1-based) in the exhibitors' lightbox, after the novelty's; 0 without a photo. */
export const exhibitorPhotoNumber = ({ novelty, exhibitors = [] }: Scenes, exhibitor: NativityExhibitor) => {
  const n = photoNumber(exhibitors, exhibitor);
  return n && n + (novelty?.photo ? 1 : 0);
};

import type { GroupLink, GroupPage } from "@/content/types/activities";
import type { AlbumPhoto } from "@/content/types/gallery";

// The group pages (design/DESIGN.md §27).

/** Every photo the page's lightbox shows: the hero first, then the "Fotografie" grid's photos. */
export function groupPhotoSet(group: Pick<GroupPage, "hero" | "photos">): AlbumPhoto[] {
  const hero = group.hero ? [{ small: group.hero.small, large: group.hero.src }] : [];
  return [...hero, ...(group.photos ?? [])];
}

/** "Další skupiny": the first `size` groups other than the current one, in the list's order (§27.1). */
export const otherGroups = <T extends Pick<GroupLink, "id">>(groups: T[], currentId: string, size = 3): T[] =>
  groups.filter((g) => g.id !== currentId).slice(0, size);

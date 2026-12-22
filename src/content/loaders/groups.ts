import type { GroupPage } from "@/content/types/activities";
import data from "@/content/groups.json";
import { contacts } from "./parish";
import { links } from "@/content/site";
import { groupPhotos } from "@/lib/activities/photos";
import { groupsFileSchema } from "@/lib/activities/schema";
import { parseOrThrow } from "@/lib/shared/parse";

// The group pages (design/DESIGN.md §27), src/content/groups.json, served at /aktivity/<id>/ by
// src/app/aktivity/[group]/, rebuilt from the old site's /schola, /chramovy_sbor, /spolecenstvi_mladych/setkavani and
// /katecheze_pro_deti/pravidelne (public/.htaccess redirects them). Texts the old pages did not have are drafts from
// the design (§27.1): times, places and contacts are to be confirmed by each group. Photos and video thumbnails are
// uploaded to skupiny/<id>/; `photos` is how many there are (groupPhotos()). The choir's downloads are one shared
// folder: a folder per song, in it a folder per voice with its part (PDF) and melody (MP3). Checked on import, so a
// broken file fails the build naming the field.

const parsed = parseOrThrow(groupsFileSchema, data, "src/content/groups.json");

/** The groups with a page here, one route each; also "Další skupiny", in this order. */
export const groupPages: GroupPage[] = parsed.groups.map(({ href, photos, where, ...group }) => {
  const page: GroupPage = { ...group, href: links[href] };
  if (where) {
    const { address, ...place } = where;
    page.where =
      address === undefined
        ? place
        : { ...place, address: typeof address === "string" ? address : `${address.before ?? ""}${contacts.street}` };
  }
  if (photos) page.photos = groupPhotos(group.id, photos);
  return page;
});

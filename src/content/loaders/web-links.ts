import type { LinkGroup } from "@/content/types/links";
import data from "@/content/web-links.json";
import { parish } from "@/content/site";
import { webLinksFileSchema } from "@/lib/links/schema";
import { parseOrThrow } from "@/lib/shared/parse";

// Odkazy (design/DESIGN.md §23), src/content/web-links.json: the external sites the parish recommends, regrouped from
// the old site's /odkazy. "Obce farnosti" takes its links from `parish.villages` (site.ts), as the footer lists the
// same villages. Checked on import, so a broken file fails the build naming the field.

const parsed = parseOrThrow(webLinksFileSchema, data, "src/content/web-links.json");

export const linkGroups: LinkGroup[] = parsed.groups.map((group) => ({
  ...group,
  links: Array.isArray(group.links) ? group.links : parish.villages,
}));

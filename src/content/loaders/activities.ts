import type { ActivityGroup } from "@/content/types/activities";
import data from "@/content/activities.json";
import { links } from "@/content/site";
import { activitiesFileSchema } from "@/lib/activities/schema";
import { parseOrThrow } from "@/lib/shared/parse";

// Seznam aktivit (design/DESIGN.md §25), src/content/activities.json: from the old site's /aktivity, shortened like
// the design. MK = Moravské Knínice. Contacts are names only; add a phone or e-mail only for people who agreed
// (GDPR). An activity's `href` is stored as its key in `links`. Checked on import, so a broken file fails the build
// naming the field.

const parsed = parseOrThrow(activitiesFileSchema, data, "src/content/activities.json");

export const activityGroups: ActivityGroup[] = parsed.groups.map((group) => ({
  ...group,
  activities: group.activities.map(({ href, ...activity }) => (href ? { ...activity, href: links[href] } : activity)),
}));

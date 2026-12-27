import "server-only";
import { campPage } from "@/content/loaders/camp";
import { links, navGroups as siteGroups, type NavGroup } from "@/content/site";
import { campPageTitle } from "@/lib/camp/page";

// The "Více" menu and the footer (design/DESIGN.md §20) with "Tábor <year>" first in the Tábor group while the year has
// its page (§29.7).

type Group = Omit<NavGroup, "links"> & { links: { label: string; href: string }[] };

export const navGroups: Group[] = siteGroups.map((group) => ({
  ...group,
  links:
    campPage && group.links.some((link) => link.href === links.campAbout)
      ? [{ label: campPageTitle(campPage.year), href: campPage.href }, ...group.links]
      : [...group.links],
}));

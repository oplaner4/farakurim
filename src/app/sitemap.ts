import type { MetadataRoute } from "next";
import { ARCHIVE_YEARS } from "@/components/news/ArchivePage";
import { campPage } from "@/content/loaders/camp";
import { groupPages } from "@/content/loaders/groups";
import { events } from "@/content/loaders/news";
import { links, SITE_URL } from "@/content/site";
import { archiveYears, archiveYearHref } from "@/lib/news/archive";
import { eventHref } from "@/lib/news/events";

// `/sitemap.xml`, written by `next build` like the pages. Every indexable page, as absolute URLs on SITE_URL.
// The Aktuality filter pages (`/aktuality/tyden/`, …) are left out: they re-list the events of `/aktuality/`,
// and the Archiv Petrklíče pages are noindex.
export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  const paths = [
    links.home,
    links.news,
    ...events.map(eventHref),
    links.newsArchive,
    ...archiveYears(ARCHIVE_YEARS).map((y) => archiveYearHref(y.slug)),
    links.services,
    links.calendar,
    links.gallery,
    links.petrklic,
    links.contacts,
    links.support,
    links.supportArchive,
    links.webLinks,
    links.privacy,
    links.chronicle,
    links.parishCouncil,
    links.councilMinutes,
    links.priestsFromParish,
    links.synod,
    links.questionnaireConsent,
    links.religiousEducation,
    links.activities,
    ...groupPages.map((group) => group.href),
    ...(campPage ? [campPage.href] : []),
    links.campAbout,
    links.campTeam,
    links.campContact,
    links.campYears,
    links.campTerms,
    links.nativity,
  ];
  return paths.map((path) => ({ url: `${SITE_URL}${path}` }));
}

import type { CalendarId } from "@/content/types/calendar";

// The site's routes, menus and settings. The parish's own data (contacts, priest, carousel…) is content/parish.json,
// read by content/loaders/parish.ts; never import that here, as client components import this file.

/** Public origin of the site: absolute URLs in metadata, JSON-LD and calendar files. */
export const SITE_URL = "https://farakurim.cz";
/** The site's host name: "farakurim.cz" (external links, calendar file UIDs). */
export const SITE_HOST = new URL(SITE_URL).hostname;

export const links = {
  home: "/",
  news: "/aktuality/",
  newsArchive: "/aktuality/archiv/",
  services: "/porad_bohosluzeb/",
  gallery: "/fotogalerie/",
  petrklic: "/petrklic/aktualni/",
  petrklicArchive: "/petrklic/archiv/",
  contacts: "/kontakty/",
  calendar: "/kalendar/",
  support: "/financni_podpora/aktualne/",
  supportArchive: "/financni_podpora/starsi/",
  religiousEducation: "/vyuka_nabozenstvi/",
  activities: "/aktivity/",
  chronicle: "/kronika_prehled_udalosti/",
  /** Betlémy (design/DESIGN.md §30): one page for the exhibition, its contest and the walk through Kuřim. */
  nativity: "/betlemy/",
  /** Tábor (design/DESIGN.md §29): the old site's routes. O táboru is "Tábor" in the breadcrumb. */
  campAbout: "/farni_tabor/informace/",
  campTeam: "/farni_tabor/vedouci/",
  campContact: "/farni_tabor/kontakt/",
  campYears: "/farni_tabor/rocniky/",
  /** What the parents agree to by registering a child; the registration form links here. */
  campTerms: "/farni_tabor/podminky/",
  /** Group pages live under Seznam aktivit (`/aktivity/<group id>/`), like their breadcrumb. */
  schola: "/aktivity/schola/",
  choir: "/aktivity/chramovy_sbor/",
  youth: "/aktivity/spolecenstvi_mladych/",
  catechesis: "/aktivity/katecheze_pro_deti/",
  parishCouncil: "/pastoracni_rada/clenove/",
  councilMinutes: "/pastoracni_rada/zapisy/",
  priestsFromParish: "/knezi_rodaci/",
  synod: "/synoda/",
  /** The consent to processing personal data in the parish questionnaires. */
  questionnaireConsent: "/gdpr/",
  webLinks: "/odkazy/",
  privacy: "/ochrana-osobnich-udaju/",
  /** Lapentor tour copied from the old site; served at this path, not part of the repo. */
  virtualTour: "/virtualni_prohlidka/",
  viraCz: "https://www.vira.cz/",
};

/**
 * `color` is the section colour of the page, used for the current page's nav item. Petrklíč's place is the seasonal
 * item (design/DESIGN.md §4.1a): Betlémy or Tábor in their season (`seasonalNav`), Petrklíč the rest of the year.
 */
export const mainNav = [
  { label: "Úvod", href: links.home, color: "blue" },
  { label: "Aktuality", href: links.news, color: "magenta" },
  { label: "Bohoslužby", href: links.services, color: "blue" },
  { label: "Fotogalerie", href: links.gallery, color: "green" },
  { label: "Petrklíč", href: links.petrklic, color: "orange" },
  { label: "Kontakty", href: links.contacts, color: "blue" },
] as const;

/** The seasonal items in Petrklíč's place, with the icon in their section's ink; Tábor's href is the next camp's page. */
export const seasonalNav = {
  nativity: { label: "Betlémy", href: links.nativity, color: "orange" },
  camp: { label: "Tábor", href: links.campAbout, color: "magenta" },
} as const;

/**
 * Secondary pages, grouped for the "Více" menu and the sitemap footer (design/DESIGN.md §20.1). `color` is the
 * group's shard colour; the main menu items are not repeated here.
 */
export const navGroups = [
  {
    title: "Farnost",
    color: "blue",
    links: [
      { label: "Kalendář", href: links.calendar },
      { label: "Finanční podpora", href: links.support },
      { label: "Pastorační rada – členové", href: links.parishCouncil },
      { label: "Zápisy pastorační rady", href: links.councilMinutes },
      { label: "Kronika farnosti", href: links.chronicle },
      { label: "Kněží – rodáci", href: links.priestsFromParish },
      { label: "Odkazy", href: links.webLinks },
    ],
  },
  {
    title: "Život ve farnosti",
    color: "green",
    links: [
      { label: "Schola", href: links.schola },
      { label: "Chrámový sbor", href: links.choir },
      { label: "Katecheze pro děti", href: links.catechesis },
      { label: "Výuka náboženství", href: links.religiousEducation },
      { label: "Společenství mladých", href: links.youth },
      { label: "Betlémy", href: links.nativity },
      { label: "Seznam aktivit", href: links.activities },
    ],
  },
  {
    title: "Tábor",
    color: "magenta",
    links: [
      { label: "O táboru", href: links.campAbout },
      { label: "Vedoucí", href: links.campTeam },
      { label: "Kontakt", href: links.campContact },
      { label: "Ročníky", href: links.campYears },
    ],
  },
  {
    title: "Petrklíč a archivy",
    color: "orange",
    links: [
      { label: "Petrklíč – aktuální číslo", href: links.petrklic },
      { label: "Archiv Petrklíče", href: links.petrklicArchive },
      { label: "Archiv aktualit", href: links.newsArchive },
    ],
  },
] as const;

export type NavGroup = (typeof navGroups)[number];

/**
 * The parish's public Google Calendars (design/DESIGN.md §16.1). "Kalendář v telefonu" builds every subscribe link
 * from the ID and the name (§16.6, `src/lib/calendar/subscribe.ts`).
 */
export const parishCalendars: Record<CalendarId, { name: string; googleId: string }> = {
  services: { name: "Bohoslužby", googleId: "hho1ik2s8pu7742kv6eojt0tno@group.calendar.google.com" },
  events: { name: "Události", googleId: "04gtmq4vqvu2jg624uiu2o0d18@group.calendar.google.com" },
};

/**
 * Browser key for the Google Calendar API, restricted to the site's referrer. Without it (local and CI builds), the
 * calendars fall back to entries generated from the schedule and the events (`server/calendar.ts`).
 */
export const GOOGLE_CALENDAR_API_KEY = process.env.NEXT_PUBLIC_GOOGLE_CALENDAR_API_KEY || undefined;

/**
 * The self-hosted Matomo (`https://statistiky.farakurim.cz`) and the site's ID in it. Without both, no statistics
 * are collected (local and dev builds). Public in the built JS, like the calendar key.
 */
export const MATOMO_URL = process.env.NEXT_PUBLIC_MATOMO_URL || undefined;
export const MATOMO_SITE_ID = process.env.NEXT_PUBLIC_MATOMO_SITE_ID || undefined;

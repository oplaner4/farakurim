import type { CarouselSlide } from "@/content/types/home";
import { type Contacts, type Parish, parishFileSchema, type SocialLink } from "@/lib/contacts/schema";
import { parseOrThrow } from "@/lib/shared/parse";
import data from "@/content/parish.json";

// The parish's site-wide data (src/content/parish.json): Kontakty, the footer, the homepage's contacts and carousel.
// The routes, the menu and the settings are code (content/site.ts), which must not import this file: client components
// take their links from it, and would load zod and this data with them. Checked on import, so a broken file fails the
// build naming the field.

const parsed = parseOrThrow(parishFileSchema, data, "src/content/parish.json");

/**
 * The name, the municipalities (`villages`: linked to their websites in the footer and on Odkazy), the bank account and
 * the identifikační číslo (`ico`).
 */
export const parish: Parish = parsed.parish;

/**
 * The parish office: its address, `venue` (the fara: the map link), `mapEmbed` (the Mapy.com embed: the share link
 * mapy.com/s/lamepuvozu, resolved to Czech), `phone` (the priest's mobile, the parish's only phone), office hours.
 */
export const contacts: Contacts = parsed.contacts;

export const priest = parsed.priest;

export const socialLinks: SocialLink[] = parsed.socialLinks;

/** "Náměty a chyby na webu" (Kontakty). */
export const webmaster = parsed.webmaster;

/** The homepage hero's photos, in their order. */
export const carouselSlides: CarouselSlide[] = parsed.carouselSlides;

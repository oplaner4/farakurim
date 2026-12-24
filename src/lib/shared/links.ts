import { SITE_HOST } from "@/content/site";
import type { Position, Venue } from "@/content/types/venues";

/** `tel:` link of a Czech phone number written with spaces ("723 661 146"). */
export const telHref = (phone: string) => `tel:+420${phone.replace(/\s/g, "")}`;

/** Mapy.cz search. */
export const mapHref = (query: string) => `https://mapy.cz/zakladni?q=${encodeURIComponent(query)}`;

/** Mapy.cz with a pin at the position: exact, where a search is Mapy's guess. */
export const positionMapHref = ({ lat, lon }: Position) =>
  `https://mapy.cz/zakladni?source=coor&id=${lon}%2C${lat}&x=${lon}&y=${lat}&z=17`;

/** The embedded Mapy.com map (an iframe's address, in Czech) with a pin at the position. */
export const positionMapEmbed = ({ lat, lon }: Position) =>
  `https://mapy.com/cs/turisticka?l=0&source=coor&id=${lon}%2C${lat}&x=${lon}&y=${lat}&z=17&frame=1`;

/** A venue's map link: a pin at its position. */
export const venueMapHref = (venue: Venue) => positionMapHref(venue.position);

/** An absolute http(s) link to another site; the parish's own domain, relative links, mailto: and tel: are not. */
export function isExternalHref(href: string | undefined): boolean {
  if (!href || !/^https?:\/\//i.test(href)) return false;
  return new URL(href).hostname.replace(/^www\./, "") !== SITE_HOST;
}

/** Spread on an `<a>` that always leads to another site (Mapy.cz): it opens in a new tab. */
export const NEW_TAB = { target: "_blank", rel: "noopener noreferrer" } as const;

/** Spread on an `<a>` whose href may lead elsewhere: external links open in a new tab. */
export const externalLinkAttrs = (href: string | undefined) => (isExternalHref(href) ? NEW_TAB : {});

/** The same for links inside content HTML (events, service sheets). */
export const withExternalLinkTargets = (html: string) =>
  html.replace(/<a\s([^>]*?)href="([^"]*)"([^>]*)>/g, (tag, before: string, href: string, after: string) =>
    isExternalHref(href) && !/\starget=/.test(tag)
      ? `<a ${before}href="${href}"${after} target="_blank" rel="noopener noreferrer">`
      : tag,
  );

/**
 * A click that should follow the link as usual (new tab or window, download) instead of being handled by the page
 * (a lightbox, "Načíst další").
 */
export const isModifiedClick = (e: Pick<MouseEvent, "button" | "metaKey" | "ctrlKey" | "shiftKey" | "altKey">) =>
  e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey;

/** The host a link card shows: "https://www.vaticannews.va/cs.html" → "vaticannews.va". */
export const displayDomain = (href: string) => new URL(href).hostname.replace(/^www\./, "");

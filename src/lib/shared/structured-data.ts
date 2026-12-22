import { format } from "date-fns";
import { SITE_URL } from "@/content/site";
import type { NewsEvent } from "@/content/types/news";
import type { IsoDate } from "@/content/types/shared";
import type { Venue } from "@/content/types/venues";
import { openSeason } from "@/lib/contacts/office-hours";
import type { Contacts, Parish } from "@/lib/contacts/schema";
import { telHref } from "./links";
import { eventTimes } from "@/lib/news/timing";
import { inPrague, pragueDateTime } from "./prague";

const isoDateTime = (date: string, time: string) =>
  format(pragueDateTime(date, time), "yyyy-MM-dd'T'HH:mmXXX", { in: inPrague });

/** schema.org/Event of a detail page (design/DESIGN.md §13.5); dates with the Prague offset when timed. */
/** schema.org's status of a cancelled or postponed event (§13.7); a postponed one also names its first date. */
function eventStatusJsonLd({ change }: NewsEvent) {
  if (change?.status === "cancelled") return { eventStatus: "https://schema.org/EventCancelled" };
  if (change?.status === "moved") {
    const { previousStart, previousStartTime } = change;
    return {
      eventStatus: "https://schema.org/EventRescheduled",
      previousStartDate: previousStartTime ? isoDateTime(previousStart, previousStartTime) : previousStart,
    };
  }
  return {};
}

/** The event's place: with a venue, its postal address and position. */
function placeJsonLd(place: string, venue?: Venue) {
  if (!venue) return { "@type": "Place", name: place, address: place };
  const { streetAddress, postalCode, municipality, country } = venue.address;
  return {
    "@type": "Place",
    name: place,
    address: {
      "@type": "PostalAddress",
      ...(streetAddress && { streetAddress }),
      ...(postalCode && { postalCode }),
      addressLocality: municipality,
      addressCountry: country,
    },
    geo: { "@type": "GeoCoordinates", latitude: venue.position.lat, longitude: venue.position.lon },
  };
}

/** `organizer` is the parish's name. */
export function eventJsonLd(event: NewsEvent, url: string, organizer: string, venue?: Venue) {
  const { start, end = start } = event;
  const { startTime, endTime } = end === start ? eventTimes(event) : {};
  return {
    "@context": "https://schema.org",
    "@type": "Event",
    name: event.title,
    description: event.lead ?? event.text,
    startDate: startTime ? isoDateTime(start, startTime) : start,
    endDate: startTime && endTime ? isoDateTime(start, endTime) : end,
    eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
    ...eventStatusJsonLd(event),
    ...(event.place && { location: placeJsonLd(event.place, venue) }),
    // Uploaded posters are root-relative; search engines need the full URL.
    ...(event.poster && { image: new URL(event.poster.src, SITE_URL).href }),
    url,
    organizer: { "@type": "Organization", name: organizer, url: SITE_URL },
  };
}

const SCHEMA_DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const hhmm = (time: string) => time.padStart(5, "0");
const validSeason = ({ from, to }: { from: IsoDate; to: IsoDate }) => ({ validFrom: from, validThrough: to });

/**
 * schema.org/Church of the Kontakty page (design/DESIGN.md §15.3) and the home page: address, phone, e-mail, office
 * hours. The shared `@id` tells search engines both pages describe the same parish. A slot with a yearly break is
 * valid only for its season around `today` (the build day), so the break is not published as open.
 */
export function parishJsonLd(
  url: string,
  today: IsoDate,
  { parish, contacts }: { parish: Pick<Parish, "name">; contacts: Contacts },
) {
  return {
    "@context": "https://schema.org",
    "@type": "Church",
    "@id": `${SITE_URL}/#farnost`,
    name: parish.name,
    url,
    address: {
      "@type": "PostalAddress",
      streetAddress: contacts.street,
      postalCode: contacts.postalCode,
      addressLocality: contacts.town,
      addressCountry: "CZ",
    },
    telephone: telHref(contacts.phone).slice("tel:".length),
    email: contacts.email,
    openingHoursSpecification: contacts.officeHours.map((slot) => ({
      "@type": "OpeningHoursSpecification",
      dayOfWeek: `https://schema.org/${SCHEMA_DAYS[slot.weekday]}`,
      opens: hhmm(slot.from),
      closes: hhmm(slot.to),
      ...(slot.closed && validSeason(openSeason(slot.closed, today))),
    })),
  };
}

/** JSON for a <script type="application/ld+json">, with `<` escaped so the content can't close the tag. */
export const jsonLdScript = (data: object) => JSON.stringify(data).replace(/</g, "\\u003c");

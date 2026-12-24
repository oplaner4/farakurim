import type { Venue } from "@/content/types/venues";
import { positionMapEmbed } from "@/lib/shared/links";

/** The parish office's address in the parts the pages write, and the embedded map (`mapEmbed`) of its position. */
export type OfficeAddress = { street: string; postalCode: string; town: string; mapEmbed: string };

/** The address and map of the office's `venue`; throws when the list lacks it, or it its street or postal code. */
export function officeAddress(id: string, venue: Venue | undefined): OfficeAddress {
  if (!venue) throw new Error(`the parish office's venue ${id} is not in the venue list`);
  const { streetAddress, postalCode, municipality } = venue.address;
  if (!streetAddress || !postalCode) {
    throw new Error(`the parish office's venue ${id} needs a street address and a postal code`);
  }
  return { street: streetAddress, postalCode, town: municipality, mapEmbed: positionMapEmbed(venue.position) };
}

import type { Venue, VenueAddress } from "@/content/types/venues";

/**
 * An address as Mapy.com writes it: "Křížkovského 55/5, 664 34 Kuřim, Česko", "Vranovská 766/103, 614 00 Brno -
 * Husovice, Česko"; the parts it lacks left out.
 */
export function formatAddress({ streetAddress, part, postalCode, municipality, country }: VenueAddress): string {
  const town = [postalCode, part ? `${municipality} - ${part}` : municipality].filter(Boolean).join(" ");
  return [streetAddress, town, country].filter(Boolean).join(", ");
}

/** Where a venue is, for the calendars: its name and address. */
export const venueLocation = (venue: Venue): string => `${venue.name}, ${formatAddress(venue.address)}`;

/** An address that names the country, as `venueLocation()` and Google write it: the first part, the town. */
const FULL_ADDRESS = /^(?:([^,]+), )?(?:.+, )?(?:\d{3} ?\d{2} )?([^,]+), (?:Česko|Česká republika|Czechia)$/;

/** Where a venue is, short: "Fara, Kuřim" from its `venueLocation()`; a text that is not a full address unchanged. */
export function shortLocation(location: string): string {
  const [, name, town] = FULL_ADDRESS.exec(location.trim()) ?? [];
  if (!town) return location;
  return name && name !== town ? `${name}, ${town}` : town;
}

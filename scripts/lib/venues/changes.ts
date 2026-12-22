import { isDeepStrictEqual } from "node:util";
import type { Venue } from "@/content/types/venues";

// What a change to the venue list may do when nobody but a reviewer checks it. A run that only needs a venue for its
// record adds venues and aliases, never changing or removing a venue already there (services, Kontakty, Betlémy and
// events refer to them, and a church's address is part of every upcoming service in the Bohoslužby calendar). A run
// asked to change a venue may also rename and move one, inside its municipality.

const withoutAliases = ({ aliases: _, ...venue }: Venue) => venue;

/** Why `after` is more than `before` with venues and aliases added; undefined when it is only that. */
export function venueListChangeProblem(before: Venue[], after: Venue[]): string | undefined {
  for (const old of before) {
    const now = after.find((v) => v.id === old.id);
    if (!now) return `it removes the venue ${old.id}`;
    if (!isDeepStrictEqual(withoutAliases(now), withoutAliases(old))) return `it changes the venue ${old.id}`;
    const kept = new Set(now.aliases ?? []);
    const dropped = (old.aliases ?? []).find((alias) => !kept.has(alias));
    if (dropped !== undefined) return `it removes the alias "${dropped}" of ${old.id}`;
  }
  return undefined;
}

/**
 * Why `after` is more than `before` with venues and aliases added and venues renamed or moved; undefined when it is
 * only that. A venue keeps its id and municipality, and the parish office (`office`) its address, which is Kontakty's.
 */
export function venueListEditProblem(before: Venue[], after: Venue[], office?: string): string | undefined {
  for (const old of before) {
    const now = after.find((v) => v.id === old.id);
    if (!now) return `it removes the venue ${old.id}`;
    if (now.address.municipality !== old.address.municipality) return `it moves ${old.id} to another municipality`;
    if (old.id === office && !isDeepStrictEqual(now.address, old.address)) {
      return `it changes the address of ${old.id}, the parish office`;
    }
    const kept = new Set(now.aliases ?? []);
    const dropped = (old.aliases ?? []).find((alias) => !kept.has(alias));
    if (dropped !== undefined) return `it removes the alias "${dropped}" of ${old.id}`;
  }
  return undefined;
}

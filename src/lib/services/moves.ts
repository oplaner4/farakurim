import type { PlaceId, ServiceEntry } from "@/content/types/services";
import type { ClockTime } from "@/content/types/shared";
import { clockMinutes } from "@/lib/shared/clock";
import { fromClockTime } from "@/lib/shared/czech";

// A mass moved to another time of the same day and church, as the service sheets and the schedule exceptions only say
// by listing the day's services: the Bohoslužby calendar moves the regular mass's event, the Pořad bohoslužeb page
// tags the new time "přesunuto z 9:00".

/**
 * The longest move: the service sheets of 2023–2025 shift a mass or swap two churches' times by at most 3 hours
 * (hody), while an evening mass replaced by a morning one or a feast's own times (Christmas, the Easter Vigil) are 7 or
 * more hours apart, and those are a cancelled mass and another one.
 */
const MAX_MOVE_MINUTES = 3 * 60;

/** The mass `movedFrom` the regular schedule's time now held at `time`, in the same church. */
export type ServiceMove = { place: PlaceId; time: ClockTime; movedFrom: ClockTime };

const isMass = (service: ServiceEntry) => !service.title;

/** Whatever its title, a service at the same time and place holds the slot. */
const sameSlot = (a: ServiceEntry, b: ServiceEntry) => a.time === b.time && a.place === b.place;

/** One entry per time, as two identical sheet rows are one service. */
const uniqueTimes = (services: ServiceEntry[]) =>
  services.filter((service, index) => services.findIndex((other) => other.time === service.time) === index);

/**
 * The clear moves of one date, given its regular services (`regularDay`) and the ones held (`planned`): per church,
 * the only regular mass whose time holds no service any more and the only mass held at a time the regular schedule
 * has no service at, at most `MAX_MOVE_MINUTES` apart. Any other change (two of either, a longer shift, a move to
 * another church or day, a titled service) is no move.
 */
export function serviceMoves(regularDay: ServiceEntry[], planned: ServiceEntry[]): ServiceMove[] {
  const dropped = regularDay.filter((s) => isMass(s) && !planned.some((p) => sameSlot(p, s)));
  const added = planned.filter((s) => isMass(s) && !regularDay.some((r) => sameSlot(r, s)));
  const churches = [...new Set(dropped.map((s) => s.place))];
  return churches.flatMap((place) => {
    const from = uniqueTimes(dropped.filter((s) => s.place === place));
    const to = uniqueTimes(added.filter((s) => s.place === place));
    if (from.length !== 1 || to.length !== 1) return [];
    const shift = Math.abs(clockMinutes(to[0].time) - clockMinutes(from[0].time));
    return shift <= MAX_MOVE_MINUTES ? [{ place, time: to[0].time, movedFrom: from[0].time }] : [];
  });
}

/** The pill of a moved mass: "přesunuto z 9:30", "přesunuto ze 7:00", or "přesunuto" when the time is not known. */
export const movedLabel = (movedFrom?: ClockTime): string =>
  movedFrom ? `přesunuto ${fromClockTime(movedFrom)}` : "přesunuto";

/** The move that brought the mass `service` to its time, if any. */
export const moveTo = (moves: ServiceMove[], service: ServiceEntry): ServiceMove | undefined =>
  isMass(service) ? moves.find((m) => m.place === service.place && m.time === service.time) : undefined;

/** Whether the regular mass `service` was moved to another time. */
export const isMovedAway = (moves: ServiceMove[], service: ServiceEntry): boolean =>
  isMass(service) && moves.some((m) => m.place === service.place && m.movedFrom === service.time);

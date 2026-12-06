import { addMinutes, addMonths } from "date-fns";
import { SITE_URL, links } from "@/content/site";
import { PLACE_IDS } from "@/content/types/services";
import type {
  Place,
  PlaceId,
  RegularService,
  ScheduleException,
  ServiceEntry,
  ServiceSheetRecord,
  SheetDay,
} from "@/content/types/services";
import type { Venue, VenueId } from "@/content/types/venues";
import type { ClockTime, IsoDate } from "@/content/types/shared";
import type { DateRange } from "@/lib/calendar/agenda";
import { servicesOnDate } from "@/lib/services/masses";
import { movedTitle } from "@/lib/calendar/google-calendar";
import { venueLocation } from "@/lib/shared/venues";
import { isMovedAway, moveTo, serviceMoves } from "@/lib/services/moves";
import { isChangedMass, periodDates, scheduleExceptions } from "@/lib/services/service-sheet";
import { clockMinutes } from "@/lib/shared/clock";
import { fromClockTime } from "@/lib/shared/czech";
import { inPrague, pragueDate, pragueDateTime } from "@/lib/shared/prague";
import { pragueTime, type GoogleEventBody } from "./google-body";

// What the Bohoslužby calendar should hold: one Google event per service of the next six months, as the Pořad
// bohoslužeb page and the Kalendář show them, and a "Zrušeno: " one for a regular service a sheet or an exception drops.
// A mass clearly moved to another time of the day in its church (`serviceMoves`) keeps the Google id of its regular
// time, so the sync moves that event, titled "Přesunuto: … (z 9:30)" (`movedTitle`), instead of cancelling it and
// adding another.

export type ServicesContent = {
  regular: RegularService[];
  /** Sorted by `validFrom`. */
  sheets: ServiceSheetRecord[];
  later: ScheduleException[];
  places: Record<PlaceId, Place>;
  /** The churches, the events' location. */
  venues: Record<VenueId, Venue>;
};

export type DesiredService = {
  googleId: string;
  date: IsoDate;
  time: ClockTime;
  place: PlaceId;
  status: "regular" | "changed" | "moved" | "cancelled";
  /** The regular time a moved mass comes from: its id is that time's, its title says "(z 9:30)". */
  movedFrom?: ClockTime;
  /** The summary, location, description, start and end. */
  body: GoogleEventBody;
};

/** The marker on the last line of every generated event's description. */
export const SERVICES_URL = `${SITE_URL}${links.services}`;

const WINDOW_MONTHS = 6;
const DEFAULT_MINUTES = 60;
const MASS_TITLE = "Mše svatá";
/** A moved mass's title and line name its regular time (`summaryOf`, `statusLine`). */
type FixedStatus = Exclude<DesiredService["status"], "moved">;
const STATUS_PREFIXES: Record<FixedStatus, string> = {
  regular: "",
  changed: "Změna: ",
  cancelled: "Zrušeno: ",
};
const STATUS_LINES: Record<FixedStatus, string | undefined> = {
  regular: undefined,
  changed: "Změna oproti pravidelnému pořadu bohoslužeb.",
  cancelled: "Tato bohoslužba se nekoná.",
};

/** The event's title: a moved mass's says where it comes from (`movedTitle`), the others carry their status's prefix. */
const summaryOf = (base: string, status: DesiredService["status"], movedFrom?: ClockTime): string =>
  status === "moved" ? movedTitle(base, movedFrom && fromClockTime(movedFrom)) : `${STATUS_PREFIXES[status]}${base}`;

/** The description's line of the status, if any. */
function statusLine(status: DesiredService["status"], movedFrom?: ClockTime): string | undefined {
  if (status !== "moved") return STATUS_LINES[status];
  return movedFrom && `Přesunuto ${fromClockTime(movedFrom)}.`;
}

/** A deterministic Google id: lowercase hex of the key, so it never collides with an Události id (`<id>/<key>`). */
export const serviceEventId = (date: IsoDate, time: ClockTime, place: PlaceId, title = ""): string =>
  Buffer.from(`services/${date}/${time}/${place}/${title}`, "utf8").toString("hex");

/** From today to six months ahead, in Prague. */
export const servicesWindow = (today: IsoDate): DateRange => ({
  from: today,
  to: pragueDate(addMonths(pragueDateTime(today, "12:00"), WINDOW_MONTHS, { in: inPrague })),
});

/** A regular service is kept when the day has a service at its time and place, whatever its title. */
const sameSlot = (a: ServiceEntry, b: ServiceEntry) => a.time === b.time && a.place === b.place;

/**
 * Cancelled, moved (`serviceMoves`), or changed when it is not a regular mass of the date (`isChangedMass`) or the
 * sheet marks its row changed; else regular.
 */
function statusOf(
  { time, place, title }: ServiceEntry,
  { cancelled, movedFrom }: { cancelled: boolean; movedFrom?: ClockTime },
  { date, regular, sheetDay }: { date: IsoDate; regular: RegularService[]; sheetDay?: SheetDay },
): DesiredService["status"] {
  if (cancelled) return "cancelled";
  if (movedFrom) return "moved";
  const changed =
    (!title && isChangedMass(date, time, place, regular)) ||
    !!sheetDay?.rows.some((r) => r.time === time && r.place === place && r.changed);
  return changed ? "changed" : "regular";
}

/** One hour, or the next service of the church (`later` of the day, the cancelled ones too) when that comes sooner. */
function endOf(date: IsoDate, { time, place }: ServiceEntry, later: { service: ServiceEntry }[]): Date {
  const defaultEnd = addMinutes(pragueDateTime(date, time), DEFAULT_MINUTES);
  const next = later.find((o) => o.service.place === place && o.service.time !== time);
  const nextAt = next && pragueDateTime(date, next.service.time);
  return nextAt && nextAt < defaultEnd ? nextAt : defaultEnd;
}

/** The desired services of every date of `range`, by date and time, with the cancelled regular ones among them. */
export function desiredServices(content: ServicesContent, range: DateRange): DesiredService[] {
  const { regular, sheets, later, places, venues } = content;
  const exceptions = scheduleExceptions(sheets, later, PLACE_IDS);
  const events = periodDates(range.from, range.to).flatMap((date) => {
    // The newer sheet wins a day two sheets share, as in `scheduleExceptions`.
    const sheetDay = sheets
      .findLast((s) => s.validFrom <= date && date <= s.validTo)
      ?.days.find((d) => d.date === date);
    const planned = servicesOnDate(date, { regular, exceptions });
    const regularDay = servicesOnDate(date, { regular, exceptions: [] });
    const moves = serviceMoves(regularDay, planned);
    const dropped = regularDay.filter((s) => !planned.some((p) => sameSlot(p, s)) && !isMovedAway(moves, s));
    const all = [
      ...planned.map((service) => ({ service, cancelled: false })),
      ...dropped.map((service) => ({ service, cancelled: true })),
    ].sort((a, b) => clockMinutes(a.service.time) - clockMinutes(b.service.time));
    return all.map(({ service, cancelled }, index) => {
      const { time, place, title } = service;
      const movedFrom = cancelled ? undefined : moveTo(moves, service)?.movedFrom;
      const status = statusOf(service, { cancelled, movedFrom }, { date, regular, sheetDay });
      const startAt = pragueDateTime(date, time);
      const church = places[place];
      // A sheet's services carry no note, so a kept one takes the note of the regular service in its slot.
      const note = service.note ?? regularDay.find((r) => sameSlot(r, service))?.note;
      const lines = [sheetDay?.feast, note, statusLine(status, movedFrom)].filter((line): line is string => !!line);
      return {
        googleId: serviceEventId(date, movedFrom ?? time, place, title),
        date,
        time,
        place,
        status,
        ...(movedFrom && { movedFrom }),
        body: {
          summary: summaryOf(`${title ?? MASS_TITLE} ${church.locative}`, status, movedFrom),
          location: venueLocation(venues[church.venue]),
          description: [...lines, "", `Pořad bohoslužeb: ${SERVICES_URL}`].join("\n"),
          start: pragueTime(startAt),
          end: pragueTime(endOf(date, service, all.slice(index + 1))),
        },
      } satisfies DesiredService;
    });
  });
  // Two identical sheet rows would write one Google id twice (a 409).
  return events.filter((event, index) => events.findIndex((o) => o.googleId === event.googleId) === index);
}

import { addDays, addMonths, differenceInCalendarDays, endOfMonth, endOfWeek, format, startOfWeek } from "date-fns";
import { cs } from "date-fns/locale/cs";
import type { CalendarEntry, CalendarId } from "@/content/types/calendar";
import type { NewsEvent } from "@/content/types/news";
import type { Place, PlaceId } from "@/content/types/services";
import type { ClockTime, IsoDate } from "@/content/types/shared";
import { calendarMove } from "@/lib/news/change";
import { eventMeetings, eventTimes } from "@/lib/news/timing";
import { clockMinutes } from "@/lib/shared/clock";
import { capitalize, plural, relativeDayName } from "@/lib/shared/czech";
import { servicesOnDate, type ScheduleSource } from "@/lib/services/masses";
import { inPrague, isIsoDate, pragueDate, pragueDateTime, pragueWeekday } from "@/lib/shared/prague";

// The Kalendář (design/DESIGN.md §16) and the homepage week calendar (§4.3a): occurrences of the two parish
// calendars, grouped by day.

/** Calendar month, `YYYY-MM`. */
export type IsoMonth = string;

export type AgendaItem = {
  key: string;
  calendar: CalendarId;
  /** Omitted for all-day items ("celý den"). */
  time?: ClockTime;
  title: string;
  place?: string;
  href?: string;
  /** Shown struck through with "zrušeno" (§11.9). */
  cancelled?: true;
  /** Shown with a "změna" pill before the title. */
  changed?: true;
  /** Shown with a "přesunuto z 9:30" pill before the title (`movedLabel`). */
  moved?: true;
  movedFrom?: string;
};

export type DateRange = { from: IsoDate; to: IsoDate };

const noon = (date: IsoDate) => pragueDateTime(date, "12:00");
const shift = (date: IsoDate, days: number) => pragueDate(addDays(noon(date), days, { in: inPrague }));
const fmt = (date: IsoDate, pattern: string) => format(noon(date), pattern, { locale: cs, in: inPrague });

/** Every date from `from` to `to`, inclusive. */
export function datesBetween(from: IsoDate, to: IsoDate): IsoDate[] {
  const result: IsoDate[] = [];
  for (let date = from; date <= to; date = shift(date, 1)) result.push(date);
  return result;
}

/** The days a month grid shows: whole weeks from Monday to Sunday. */
export function monthGridRange(month: IsoMonth): DateRange {
  const first = noon(`${month}-01`);
  return {
    from: pragueDate(startOfWeek(first, { weekStartsOn: 1, in: inPrague })),
    to: pragueDate(endOfWeek(endOfMonth(first, { in: inPrague }), { weekStartsOn: 1, in: inPrague })),
  };
}

/** `YYYY-MM` of the month `delta` months from `month`. */
export const addToMonth = (month: IsoMonth, delta: number): IsoMonth =>
  format(addMonths(noon(`${month}-01`), delta, { in: inPrague }), "yyyy-MM", { in: inPrague });

const MONTH_PARAM = /^\d{4}-(0[1-9]|1[0-2])$/;

/** `?mesic=2026-11`, or `undefined` when missing or invalid. */
export const parseMonthParam = (value: string | null): IsoMonth | undefined =>
  value && MONTH_PARAM.test(value) ? value : undefined;

/** `?den=2026-10-18`, or `undefined` when missing or not a real date. */
export function parseDayParam(value: string | null): IsoDate | undefined {
  return value && isIsoDate(value) ? value : undefined;
}

/** A time for sorting a day's items: all-day items (no time) first. */
const minutes = (time?: ClockTime) => (time ? clockMinutes(time) : -1);

/** The status fields an entry passes on to its items, only those it has. */
const statusOf = ({ cancelled, changed, moved, movedFrom }: CalendarEntry): Partial<AgendaItem> => ({
  ...(cancelled && { cancelled }),
  ...(changed && { changed }),
  ...(moved && { moved }),
  ...(movedFrom && { movedFrom }),
});

/**
 * Items per day from `from` to `to`: all-day items first, then by time. A multi-day entry shows on each of its
 * days; only the first one carries its start time.
 */
export function agendaByDate(entries: CalendarEntry[], { from, to }: DateRange): Map<IsoDate, AgendaItem[]> {
  const days = new Map<IsoDate, AgendaItem[]>(datesBetween(from, to).map((date) => [date, []]));
  for (const entry of entries) {
    const { id, calendar, title, date, end = date, time, place, href } = entry;
    if (end < from || date > to) continue;
    for (const day of datesBetween(date < from ? from : date, end > to ? to : end)) {
      days.get(day)!.push({
        key: `${calendar}:${id}:${day}`,
        calendar,
        title,
        ...(day === date && time && { time }),
        ...(place && { place }),
        ...(href && { href }),
        ...statusOf(entry),
      });
    }
  }
  for (const items of days.values()) items.sort((a, b) => minutes(a.time) - minutes(b.time));
  return days;
}

/**
 * Entries from several reads: the days of each later read (`range`) take its entries instead of the earlier
 * ones. Neighbouring month grids share a week, so an entry read twice is kept once.
 */
export function mergeEntries(
  initial: CalendarEntry[],
  reads: { range: DateRange; entries: CalendarEntry[] }[],
): CalendarEntry[] {
  if (reads.length === 0) return initial;
  const covered = (date: IsoDate) => reads.some(({ range }) => date >= range.from && date <= range.to);
  const merged = new Map<string, CalendarEntry>();
  for (const e of initial) if (!covered(e.date)) merged.set(`${e.calendar}:${e.id}`, e);
  for (const read of reads) for (const e of read.entries) merged.set(`${e.calendar}:${e.id}`, e);
  return [...merged.values()];
}

/** Whether every day of `inner` lies within `outer`. */
export const containsRange = (outer: DateRange, inner: DateRange) => inner.from >= outer.from && inner.to <= outer.to;

/** `ranges` with `range` added at the end, or the same array when it is already among them. */
export function addRange(ranges: DateRange[], { from, to }: DateRange): DateRange[] {
  return ranges.some((r) => r.from === from && r.to === to) ? ranges : [...ranges, { from, to }];
}

/**
 * - `ready`: the entries cover the range (from the build or from Google);
 * - `loading`: the range lies outside the build's and Google has not answered yet;
 * - `error`: the same, but Google failed.
 */
export type CalendarStatus = "ready" | "loading" | "error";

/**
 * Status of a shown range: `live` when the browser reads Google Calendar (an API key), `prerendered` when the
 * build's entries cover the range, `read` once Google answered for it and `failed` when its last read failed.
 */
export function calendarStatus({
  live,
  prerendered,
  read,
  failed,
}: {
  live: boolean;
  prerendered: boolean;
  read: boolean;
  failed: boolean;
}): CalendarStatus {
  if (!live || prerendered || read) return "ready";
  return failed ? "error" : "loading";
}

/** A service that takes place: a cancelled one is no service of the day's count or times. */
export const isServiceTakingPlace = (item: AgendaItem) => item.calendar === "services" && !item.cancelled;

/** "18. října, 2 bohoslužby, 1 akce", "19. října, nic v kalendáři" */
export function dayCellLabel(date: IsoDate, items: AgendaItem[]): string {
  const services = items.filter(isServiceTakingPlace).length;
  const events = items.filter((i) => i.calendar === "events").length;
  const parts = [
    services && `${services} ${plural(services, ["bohoslužba", "bohoslužby", "bohoslužeb"])}`,
    events && `${events} ${plural(events, ["akce", "akce", "akcí"])}`,
  ].filter(Boolean);
  return `${fmt(date, "d. MMMM")}, ${parts.length ? parts.join(", ") : "nic v kalendáři"}`;
}

const daysFrom = (today: IsoDate, date: IsoDate) => differenceInCalendarDays(noon(date), noon(today), { in: inPrague });

/** Day detail heading: "Dnes · Sobota 3. října", "Zítra · Neděle 4. října", "Neděle 18. října". */
export function dayHeading(date: IsoDate, today: IsoDate): string {
  const day = capitalize(fmt(date, "EEEE d. MMMM"));
  const name = relativeDayName(daysFrom(today, date));
  return name ? `${name} · ${day}` : day;
}

/** Week calendar card header: "Dnes" + "so 3. 10.", "Zítra" + "ne 4. 10.", "Pondělí" + "5. 10.". */
export function weekCardLabels(date: IsoDate, today: IsoDate): { label: string; date: string } {
  const name = relativeDayName(daysFrom(today, date));
  const short = fmt(date, "d. M.");
  if (name) return { label: name, date: `${fmt(date, "EEEEEE")} ${short}` };
  return { label: capitalize(fmt(date, "EEEE")), date: short };
}

/** Event rows a calendar day shows (§16.2, §4.3a): all of 1–2, else the first and "+N další". */
const MAX_EVENT_ROWS = 2;

/**
 * The events a day shows and how many hide behind "+N další". A cancelled event never counts towards "+N další"
 * (§11.9): it shows only in a row left free, else in the day's detail alone.
 */
export function splitEvents<T extends { cancelled?: true }>(events: T[]): { shown: T[]; hidden: number } {
  const active = events.filter((e) => !e.cancelled);
  const shownActive = active.length > MAX_EVENT_ROWS ? active.slice(0, MAX_EVENT_ROWS - 1) : active;
  const hidden = active.length - shownActive.length;
  const free = MAX_EVENT_ROWS - shownActive.length - (hidden > 0 ? 1 : 0);
  const shown = new Set([...shownActive, ...events.filter((e) => e.cancelled).slice(0, Math.max(free, 0))]);
  return { shown: events.filter((e) => shown.has(e)), hidden };
}

/** The badge for the events a day hides: "+2 další", "+5 dalších". */
export const moreEventsLabel = (hidden: number): string =>
  `+${hidden} ${plural(hidden, ["další", "další", "dalších"])}`;

/** Monday of the week (Czech weeks run Monday to Sunday). */
export const weekStart = (date: IsoDate): IsoDate =>
  pragueDate(startOfWeek(noon(date), { weekStartsOn: 1, in: inPrague }));

/** Monday to Sunday of the week `offset` weeks after the one holding `today`. */
export function weekRange(today: IsoDate, offset: number): DateRange {
  const from = shift(weekStart(today), offset * 7);
  return { from, to: shift(from, 6) };
}

/** Week calendar heading: "Tento týden", "Příští týden", "Minulý týden", "Týden 12. 10.". */
export function weekHeading(offset: number, monday: IsoDate): string {
  if (offset === 0) return "Tento týden";
  if (offset === 1) return "Příští týden";
  if (offset === -1) return "Minulý týden";
  return `Týden ${fmt(monday, "d. M.")}`;
}

/** "po 28. 9. – ne 4. 10." */
export const weekRangeLabel = ({ from, to }: DateRange) => `po ${fmt(from, "d. M.")} – ne ${fmt(to, "d. M.")}`;

/** Summary of a past day's collapsed card: "2× mše · 1 akce", "3 akce", "—". */
export function daySummary(items: AgendaItem[]): string {
  const services = items.filter(isServiceTakingPlace).length;
  const events = items.filter((i) => i.calendar === "events").length;
  const parts = [services && `${services}× mše`, events && `${events} ${plural(events, ["akce", "akce", "akcí"])}`];
  return parts.filter(Boolean).join(" · ") || "—";
}

/** Short weekday of a collapsed card: "Po". */
export const shortWeekday = (date: IsoDate) => capitalize(fmt(date, "EEEEEE"));

/** "Říjen 2026" */
export const monthHeading = (month: IsoMonth) => capitalize(fmt(`${month}-01`, "LLLL yyyy"));

/** Time column of an item: "18:30" or "celý den". */
export const itemTime = (item: AgendaItem) => item.time ?? "celý den";

// Fallback calendars for builds without a Google Calendar API key (local and CI builds), generated the way the
// mockups generate October 2026 (§16.4).

/** "Bohoslužby" occurrences from the regular schedule and its exceptions. */
export function scheduleEntries(
  source: ScheduleSource,
  places: Record<PlaceId, Place>,
  { from, to }: DateRange,
): CalendarEntry[] {
  return datesBetween(from, to).flatMap((date) =>
    servicesOnDate(date, source).map(({ time, place, title = "Mše svatá", note }) => ({
      id: `${date}-${time}-${place}`,
      calendar: "services" as const,
      title: note ? `${title} ${note}` : title,
      date,
      time,
      place: places[place].name,
    })),
  );
}

/**
 * "Události" occurrences of the event records: one entry per event, one per meeting of a series
 * (`sessions`) or one per week of a weekly series (`longTerm.weeklyAt`). Long-term events without a meeting day
 * are left out.
 */
export function newsEntries(events: NewsEvent[], href: (event: NewsEvent) => string): CalendarEntry[] {
  return events.flatMap((event): CalendarEntry[] => {
    const { id, title, start, end = start, place, longTerm } = event;
    if (longTerm === true) return [];
    const cancelled = event.change?.status === "cancelled" && { cancelled: true as const };
    const move = calendarMove(event);
    const moved = move && { moved: true as const, ...(move.from && { movedFrom: move.from }) };
    const base = { calendar: "events" as const, title, place, href: href(event), ...cancelled, ...moved };
    const atTime = (time: ClockTime | undefined) => (time ? { time } : {});
    if (event.sessions) {
      return eventMeetings(event).map((meeting) => ({
        ...base,
        id: `${id}-${meeting.start}`,
        ...(meeting.cancelled && { cancelled: true as const }),
        date: meeting.start,
        ...(meeting.end !== meeting.start && { end: meeting.end }),
        ...atTime(meeting.startTime),
      }));
    }
    const time = atTime(eventTimes(event).startTime);
    if (longTerm) {
      const weekday = pragueWeekday(start);
      return datesBetween(start, end)
        .filter((date) => pragueWeekday(date) === weekday)
        .map((date) => ({ ...base, ...time, id: `${id}-${date}`, date }));
    }
    return [{ ...base, ...time, id, date: start, ...(end !== start && { end }) }];
  });
}

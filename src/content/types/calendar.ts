import type { ClockTime, IsoDate } from "./shared";

// Kalendář (calendar.ts): entries of the parish's Google Calendars.

/** The parish's two Google Calendars (design/DESIGN.md §16.1): "Bohoslužby" and "Události" (names in `parishCalendars`). */
export type CalendarId = "services" | "events";

/**
 * One occurrence in a parish calendar, as Google Calendar returns it with recurring events expanded
 * (`singleEvents=true`). Exceptions and cancellations are already applied.
 */
export type CalendarEntry = {
  /** Unique within its calendar (Google's instance ID). */
  id: string;
  calendar: CalendarId;
  title: string;
  date: IsoDate;
  /** Last day of a multi-day entry (inclusive). */
  end?: IsoDate;
  /** Start time; omitted for all-day entries ("celý den"). */
  time?: ClockTime;
  place?: string;
  /** Detail page of the matching event record. */
  href?: string;
  /**
   * Does not take place, but stays in its day (design/DESIGN.md §11.9): a cancelled event record or meeting, or a
   * Události event whose title starts with "Zrušeno: ".
   */
  cancelled?: true;
  /** A Bohoslužby event whose title starts with "Změna: ": a service that differs from the regular schedule. */
  changed?: true;
  /**
   * An event whose title starts with "Přesunuto: ": a mass the sync moved to another time of its day, or a moved
   * event record.
   */
  moved?: true;
  /** Where a moved event comes from, with its preposition ("z 9:30", "ze soboty 17. 10."), for its pill only. */
  movedFrom?: string;
};

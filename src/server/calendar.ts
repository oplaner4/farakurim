import "server-only";
import { newsEntries, scheduleEntries, type DateRange } from "@/lib/calendar/agenda";
import { subYears } from "date-fns";
import { readCalendars, refererInit } from "@/lib/calendar/google-calendar";
import { BUILD_TIME } from "@/lib/shared/build-time";
import { pragueDate } from "@/lib/shared/prague";
import { eventHref } from "@/lib/news/events";
import { eventEnd } from "@/lib/news/timing";
import { regularServices } from "@/content/loaders/masses";
import { places } from "@/content/masses";
import { events } from "@/content/loaders/news";
import { GOOGLE_CALENDAR_API_KEY, parishCalendars, SITE_URL } from "@/content/site";
import type { CalendarEntry } from "@/content/types/calendar";
import { currentExceptions } from "./services";

// The two parish calendars (design/DESIGN.md §16.4), read at build time. Server-only: it imports all events.

/** Events older than this when the site is built have no calendar entries left to link (keeps the pages short). */
const linkedSince = pragueDate(subYears(BUILD_TIME, 1));

/** The detail pages an Události event's description may link to: the records that ended within the last year. */
export const linkablePages: string[] = events.filter((e) => eventEnd(e) >= linkedSince).map(eventHref);

/**
 * Entries of both calendars in `range`: from Google Calendar when an API key is set, otherwise fallback entries
 * generated from the regular schedule and the event records. A failing API fails the build, so a release
 * never ships an empty calendar.
 */
export async function loadCalendarEntries(range: DateRange): Promise<CalendarEntry[]> {
  if (!GOOGLE_CALENDAR_API_KEY) {
    return [
      ...scheduleEntries({ regular: regularServices, exceptions: currentExceptions }, places, range),
      ...newsEntries(events, eventHref).filter((e) => (e.end ?? e.date) >= range.from && e.date <= range.to),
    ];
  }
  return readCalendars(parishCalendars, GOOGLE_CALENDAR_API_KEY, range, linkablePages, refererInit(SITE_URL));
}

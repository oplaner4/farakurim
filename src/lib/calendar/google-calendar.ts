import { addDays, format, subMinutes } from "date-fns";
import * as z from "zod/mini";
import type { CalendarEntry, CalendarId } from "@/content/types/calendar";
import type { DateRange } from "./agenda";
import { inPrague, pragueDate, pragueDateTime } from "@/lib/shared/prague";
import { shortLocation } from "@/lib/shared/venues";
import { links as siteLinks, SITE_HOST } from "@/content/site";

// Reads the parish's public Google Calendars with the Calendar API (`events.list`, design/DESIGN.md §16.4).
// `singleEvents=true` makes Google expand recurring events and apply their exceptions, so no RRULE handling
// is needed here. Runs at build time and in the browser (the key is restricted to the site's referrer); zod/mini
// keeps the browser bundle small.
// An event of the Události calendar links to an event detail page when its description holds the page's URL
// (pasted, or imported with the page's "Přidat do kalendáře" file).

const API = "https://www.googleapis.com/calendar/v3/calendars";

/** An all-day event has `date` ("2026-10-05"), a timed one `dateTime` (RFC 3339). */
const googleTime = z.object({
  date: z.optional(z.iso.date()),
  dateTime: z.optional(z.iso.datetime({ offset: true })),
});

const googleFields = {
  id: z.string(),
  recurringEventId: z.optional(z.string()),
  status: z.optional(z.string()),
  summary: z.optional(z.string()),
  location: z.optional(z.string()),
  description: z.optional(z.string()),
  recurrence: z.optional(z.array(z.string())),
};

/** The fields of an `events.list` item the calendars use; Google's other fields are dropped. */
const googleEvent = z.object({ ...googleFields, start: googleTime, end: googleTime });

/** A deleted event: Google guarantees only its `id`, so a missing `start` or `end` becomes an empty time. */
const cancelledEvent = z.object({
  ...googleFields,
  status: z.literal("cancelled"),
  start: z._default(googleTime, {}),
  end: z._default(googleTime, {}),
});

export type GoogleEvent = z.infer<typeof googleEvent>;

/** One result page; the items are checked one by one, so a malformed event is left out instead of the calendar. */
const googleEventsPage = z.object({
  items: z.optional(z.array(z.unknown())),
  nextPageToken: z.optional(z.string()),
});

/** The events of a result page, without the ones that do not match `googleEvent`; throws for anything else. */
export function parseEventsPage(json: unknown): { events: GoogleEvent[]; nextPageToken?: string } {
  const page = googleEventsPage.parse(json);
  const events = (page.items ?? []).flatMap((item) => {
    const event = googleEvent.safeParse(item);
    if (event.success) return [event.data];
    const cancelled = cancelledEvent.safeParse(item);
    return cancelled.success ? [cancelled.data] : [];
  });
  return { events, nextPageToken: page.nextPageToken };
}

/**
 * `events.list` URL for the days of `range` (Prague time). By default Google expands recurring events
 * (`singleEvents`) and leaves out deleted ones; without `apiKey` the request is meant to carry a token instead.
 */
export function eventsUrl(
  calendarId: string,
  apiKey: string | undefined,
  { from, to }: DateRange,
  pageToken?: string,
  { singleEvents = true, showDeleted = false }: { singleEvents?: boolean; showDeleted?: boolean } = {},
): string {
  const params = new URLSearchParams({
    singleEvents: String(singleEvents),
    timeZone: "Europe/Prague",
    maxResults: "2500",
    timeMin: pragueDateTime(from, "0:00").toISOString(),
    timeMax: addDays(pragueDateTime(to, "0:00"), 1, { in: inPrague }).toISOString(),
  });
  if (apiKey) params.set("key", apiKey);
  // Google accepts `orderBy=startTime` only for expanded events.
  if (singleEvents) params.set("orderBy", "startTime");
  if (showDeleted) params.set("showDeleted", "true");
  if (pageToken) params.set("pageToken", pageToken);
  return `${API}/${encodeURIComponent(calendarId)}/events?${params}`;
}

/**
 * Fetch options for the API outside the browser: the key is restricted to the site's referrer, which a build or a
 * script has to send itself.
 */
export const refererInit = (siteUrl: string): RequestInit => ({ headers: { Referer: `${siteUrl}/` } });

const SITE_HOST_PATTERN = SITE_HOST.replace(/^www\./, "").replaceAll(".", "\\.");
// The site's URL (with or without the scheme and www.), or a bare root-relative path, then /aktuality/<id>.
const PAGE_URL = new RegExp(
  `(?<![\\w.-])(?:(?:https?://)?(?:www\\.)?${SITE_HOST_PATTERN}|(?<![\\w./:-]))(${siteLinks.news}[a-z0-9-]+)/?`,
  "g",
);

/** The event detail paths ("/aktuality/<id>/") an event description links to, also inside Google's HTML. */
export const eventPaths = (description: string | undefined): string[] =>
  [...(description ?? "").matchAll(PAGE_URL)].map((m) => `${m[1]}/`);

const dayBefore = (date: string) => pragueDate(addDays(pragueDateTime(date, "12:00"), -1, { in: inPrague }));

/** The Prague days of an event (`end` only when it spans several days) and its start time, if it is timed. */
export function eventDays({ start, end }: GoogleEvent): { date: string; end?: string; time?: string } | undefined {
  if (start.date) {
    // All-day events end on the day after their last day.
    const last = end.date ? dayBefore(end.date) : start.date;
    return { date: start.date, ...(last > start.date && { end: last }) };
  }
  if (!start.dateTime) return undefined;
  const date = pragueDate(new Date(start.dateTime));
  // An event ending at midnight belongs to the day before.
  const last = end.dateTime ? pragueDate(subMinutes(new Date(end.dateTime), 1)) : date;
  const time = format(new Date(start.dateTime), "H:mm", { in: inPrague });
  return { date, time, ...(last > date && { end: last }) };
}

/**
 * The title prefixes that carry an event's status, as the syncs write them (`statusTitle`, `movedTitle`) and
 * `parseTitle` reads them: the parish prefixes a cancelled event (§16.4), the sync a changed or a moved one too.
 */
export const STATUS_PREFIXES = { cancelled: "Zrušeno: ", changed: "Změna: ", moved: "Přesunuto: " } as const;

export type TitleStatus = keyof typeof STATUS_PREFIXES;

/** "Zrušeno: Farní den", "Změna: Mše svatá v Kuřimi" */
export const statusTitle = (status: TitleStatus, title: string): string => `${STATUS_PREFIXES[status]}${title}`;

/** Each prefix at the start of a title, in any case and with any spaces around its colon ("zrušeno:Drakiáda"). */
const PREFIX_PATTERNS = (Object.keys(STATUS_PREFIXES) as TitleStatus[]).map((status) => ({
  status,
  pattern: new RegExp(`^${STATUS_PREFIXES[status].split(":")[0]}\\s*:\\s*`, "i"),
}));

/** Where a moved event comes from, at the end of its title: " (z 9:30)", " (ze 7:00)", " (ze soboty 17. 10.)". */
const MOVED_FROM = /\s*\((ze? [^()]+)\)$/;

/**
 * The title of a moved mass or event, as `parseTitle` reads it back: "Přesunuto: Mše svatá v Kuřimi (z 9:30)",
 * "Přesunuto: Koncert (ze soboty 17. 10.)". `movedFrom`, where it comes from with its preposition, ends it when known
 * (where a phone's calendar shows it too).
 */
export const movedTitle = (title: string, movedFrom?: string): string =>
  statusTitle("moved", `${title}${movedFrom ? ` (${movedFrom})` : ""}`);

/**
 * The pill of a moved mass or event: "přesunuto z 9:30", "přesunuto ze soboty 17. 10.", or "přesunuto" without
 * `movedFrom` or where space is short (`short`).
 */
export const movedLabel = (movedFrom?: string, short = false): string =>
  movedFrom && !short ? `přesunuto ${movedFrom}` : "přesunuto";

export type ParsedTitle = {
  title: string;
  cancelled: boolean;
  changed: boolean;
  moved: boolean;
  /** Where a moved event comes from, with its preposition, from the end of its title (`movedTitle`); shown only. */
  movedFrom?: string;
};

/**
 * A Google event's title without its status prefix (`STATUS_PREFIXES`), and which one it had, as the prefix is the
 * status; a moved one also loses where it comes from (`movedTitle`).
 */
export function parseTitle(summary: string | undefined): ParsedTitle {
  const trimmed = summary?.trim() ?? "";
  const match = PREFIX_PATTERNS.map(({ status, pattern }) => ({ status, found: pattern.exec(trimmed) })).find(
    ({ found }) => found,
  );
  const status = match?.status;
  const title = match?.found ? trimmed.slice(match.found[0].length) : trimmed;
  const from = status === "moved" ? MOVED_FROM.exec(title) : null;
  return {
    title: from ? title.slice(0, from.index) : title,
    cancelled: status === "cancelled",
    changed: status === "changed",
    moved: status === "moved",
    ...(from && { movedFrom: from[1] }),
  };
}

/**
 * The place an entry shows (design/DESIGN.md §16.2), without the postal address: "Fara, Kuřim". A service in a church
 * names only the town ("Kuřim"), as each has one church; a chapel or another building keeps its name.
 */
function entryPlace(location: string, calendar: CalendarId): string {
  const place = shortLocation(location);
  return calendar === "services" ? place.replace(/^Kostel [^,]+, (?=[^,]+$)/, "") : place;
}

/**
 * Turns Google events into calendar entries. An Události event links to the first of `linkablePages` (the built
 * event detail pages) its description links to; a page not built yet is left out, so a URL pasted before the
 * release links nothing instead of a missing page.
 */
export function toEntries(events: GoogleEvent[], calendar: CalendarId, linkablePages: string[]): CalendarEntry[] {
  const pages = new Set(linkablePages);
  return events.flatMap((event): CalendarEntry[] => {
    if (event.status === "cancelled") return [];
    const days = eventDays(event);
    if (!days) return [];
    const href = calendar === "events" ? eventPaths(event.description).find((path) => pages.has(path)) : undefined;
    const { title, cancelled, changed, moved, movedFrom } = parseTitle(event.summary);
    return [
      {
        id: event.id,
        calendar,
        title: title || "Bez názvu",
        ...(cancelled && { cancelled: true as const }),
        ...(changed && { changed: true as const }),
        ...(moved && { moved: true as const }),
        ...(movedFrom && { movedFrom }),
        ...(event.location && { place: entryPlace(event.location, calendar) }),
        ...(href && { href }),
        ...days,
      },
    ];
  });
}

/**
 * All events of one calendar in `range`, following the result pages; `options` as eventsUrl() takes them, and without
 * `apiKey` `init` carries the token. Throws when the API fails.
 */
export async function fetchGoogleCalendar(
  calendarId: string,
  apiKey: string | undefined,
  range: DateRange,
  init?: RequestInit,
  options?: { singleEvents?: boolean; showDeleted?: boolean },
): Promise<GoogleEvent[]> {
  const events: GoogleEvent[] = [];
  let pageToken: string | undefined;
  do {
    const response = await fetch(eventsUrl(calendarId, apiKey, range, pageToken, options), init);
    if (!response.ok) throw new Error(`Google Calendar ${calendarId}: HTTP ${response.status}`);
    const page = parseEventsPage(await response.json());
    events.push(...page.events);
    pageToken = page.nextPageToken;
  } while (pageToken);
  return events;
}

/**
 * The entries of each of `calendars` in `range`, read in parallel (`init` as fetchGoogleCalendar() takes it);
 * `linkablePages` as toEntries() takes them. Throws when a calendar cannot be read.
 */
export async function readCalendars(
  calendars: Record<CalendarId, { googleId: string }>,
  apiKey: string,
  range: DateRange,
  linkablePages: string[],
  init?: RequestInit,
): Promise<CalendarEntry[]> {
  const ids = Object.keys(calendars) as CalendarId[];
  const lists = await Promise.all(
    ids.map(async (id) =>
      toEntries(await fetchGoogleCalendar(calendars[id].googleId, apiKey, range, init), id, linkablePages),
    ),
  );
  return lists.flat();
}

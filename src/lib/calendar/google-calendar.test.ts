import { afterEach, describe, expect, it, vi } from "vitest";
import { jsonResponse } from "@/test/fetch";
import {
  eventPaths,
  eventsUrl,
  fetchGoogleCalendar,
  parseEventsPage,
  movedLabel,
  movedTitle,
  statusTitle,
  parseTitle,
  readCalendars,
  refererInit,
  toEntries,
} from "./google-calendar";

describe("eventsUrl", () => {
  it("asks for expanded events of the Prague days", () => {
    const url = new URL(eventsUrl("abc@group.calendar.google.com", "KEY", { from: "2026-10-01", to: "2026-10-31" }));
    expect(url.pathname).toBe("/calendar/v3/calendars/abc%40group.calendar.google.com/events");
    expect(url.searchParams.get("singleEvents")).toBe("true");
    expect(url.searchParams.get("timeMin")).toBe("2026-10-01T00:00:00.000+02:00");
    // The day after the range, already in winter time.
    expect(url.searchParams.get("timeMax")).toBe("2026-11-01T00:00:00.000+01:00");
  });
});

describe("eventsUrl options", () => {
  const range = { from: "2026-10-01", to: "2026-10-31" } as const;

  it("can ask for the recurring events themselves, without orderBy", () => {
    const url = new URL(eventsUrl("abc", "KEY", range, undefined, { singleEvents: false }));
    expect(url.searchParams.get("singleEvents")).toBe("false");
    expect(url.searchParams.has("orderBy")).toBe(false);
  });

  it("can ask for deleted events and leave out the key", () => {
    const url = new URL(eventsUrl("abc", undefined, range, undefined, { showDeleted: true }));
    expect(url.searchParams.has("key")).toBe(false);
    expect(url.searchParams.get("showDeleted")).toBe("true");
    expect(url.searchParams.get("singleEvents")).toBe("true");
    expect(url.searchParams.get("orderBy")).toBe("startTime");
  });

  it("does not ask for deleted events by default", () => {
    expect(new URL(eventsUrl("abc", "KEY", range)).searchParams.has("showDeleted")).toBe(false);
  });
});

describe("parseEventsPage", () => {
  it("keeps a deleted event with only an id, and the site still ignores it", () => {
    const { events } = parseEventsPage({ items: [{ id: "gone", status: "cancelled", recurringEventId: "r" }] });
    expect(events).toHaveLength(1);
    expect(events[0]?.id).toBe("gone");
    expect(toEntries(events, "events", [])).toEqual([]);
  });

  it("still drops an active event without a start", () => {
    expect(parseEventsPage({ items: [{ id: "x" }] }).events).toEqual([]);
  });

  it("keeps the recurrence of a repeating event", () => {
    const { events } = parseEventsPage({
      items: [
        { id: "a", start: { date: "2026-10-01" }, end: { date: "2026-10-02" }, recurrence: ["RRULE:FREQ=WEEKLY"] },
      ],
    });
    expect(events[0]?.recurrence).toEqual(["RRULE:FREQ=WEEKLY"]);
  });

  const event = {
    id: "m1",
    summary: "Mše svatá",
    etag: "dropped",
    start: { dateTime: "2026-10-04T08:00:00+02:00" },
    end: { dateTime: "2026-10-04T09:00:00Z" },
  };

  it("keeps the fields the calendars use and the next page token", () => {
    expect(parseEventsPage({ kind: "calendar#events", items: [event], nextPageToken: "p2" })).toEqual({
      events: [
        {
          id: "m1",
          summary: "Mše svatá",
          start: { dateTime: "2026-10-04T08:00:00+02:00" },
          end: { dateTime: "2026-10-04T09:00:00Z" },
        },
      ],
      nextPageToken: "p2",
    });
  });

  it("leaves out a malformed event and reads a page without items", () => {
    const broken = { id: "x", start: { date: "4. 10. 2026" }, end: {} };
    expect(parseEventsPage({ items: [broken, event, null] }).events.map((e) => e.id)).toEqual(["m1"]);
    expect(parseEventsPage({})).toEqual({ events: [], nextPageToken: undefined });
  });

  it("throws for a response that is not a result page", () => {
    expect(() => parseEventsPage("<html>")).toThrow();
    expect(() => parseEventsPage({ items: "none" })).toThrow();
  });
});

describe("eventPaths", () => {
  it("finds the detail page URLs in a description, also in Google's HTML", () => {
    expect(eventPaths("Zveme.\n\nhttps://farakurim.cz/aktuality/hody-ceska/")).toEqual(["/aktuality/hody-ceska/"]);
    expect(
      eventPaths('<a href="https://www.farakurim.cz/aktuality/hody">https://www.farakurim.cz/aktuality/hody</a>'),
    ).toEqual(["/aktuality/hody/", "/aktuality/hody/"]);
    expect(eventPaths("farakurim.cz/aktuality/a-1 a /aktuality/b/")).toEqual(["/aktuality/a-1/", "/aktuality/b/"]);
  });

  it("ignores other sites and descriptions without a link", () => {
    expect(eventPaths("https://example.cz/aktuality/hody/ a https://stary.farakurim.cz/aktuality/x/")).toEqual([]);
    expect(eventPaths("Sraz na faře")).toEqual([]);
    expect(eventPaths(undefined)).toEqual([]);
  });
});

describe("refererInit", () => {
  it("sends the site as the referrer", () => {
    expect(refererInit("https://farakurim.cz")).toEqual({ headers: { Referer: "https://farakurim.cz/" } });
  });
});

describe("toEntries", () => {
  const pages = ["/aktuality/hody/", "/aktuality/vecery/"];

  it("converts timed, all-day and multi-day events", () => {
    const entries = toEntries(
      [
        {
          id: "m1",
          summary: "Mše svatá",
          location: "Kuřim",
          start: { dateTime: "2026-10-04T08:00:00+02:00" },
          end: { dateTime: "2026-10-04T09:00:00+02:00" },
        },
        { id: "h", summary: "Hody", start: { date: "2026-10-02" }, end: { date: "2026-10-05" } },
        { id: "k", summary: "Koláč", start: { date: "2026-10-07" }, end: { date: "2026-10-08" } },
        {
          id: "v_1",
          recurringEventId: "series",
          summary: "Večery",
          description: "https://farakurim.cz/aktuality/vecery/",
          start: { dateTime: "2026-10-11T18:00:00+02:00" },
          end: { dateTime: "2026-10-12T00:00:00+02:00" },
        },
      ],
      "events",
      pages,
    );
    expect(entries).toEqual([
      { id: "m1", calendar: "events", title: "Mše svatá", place: "Kuřim", date: "2026-10-04", time: "8:00" },
      { id: "h", calendar: "events", title: "Hody", date: "2026-10-02", end: "2026-10-04" },
      { id: "k", calendar: "events", title: "Koláč", date: "2026-10-07" },
      { id: "v_1", calendar: "events", title: "Večery", href: "/aktuality/vecery/", date: "2026-10-11", time: "18:00" },
    ]);
  });

  it("shows the place without its postal address, and only the town of a service in a church", () => {
    const place = (location: string, calendar: "services" | "events") =>
      toEntries([{ id: "a", location, start: { date: "2026-10-04" }, end: {} }], calendar, [])[0].place;
    const church = "Kostel sv. Maří Magdalény, Pátera Peši, 664 34 Kuřim, Česko";
    expect(place(church, "services")).toBe("Kuřim");
    expect(place(church, "events")).toBe("Kostel sv. Maří Magdalény, Kuřim");
    expect(place("Kaple sv. Jana Nepomuckého, Kuřim, Česko", "services")).toBe("Kaple sv. Jana Nepomuckého, Kuřim");
    expect(place("Kuřim", "services")).toBe("Kuřim");
  });

  it("handles an event without an end, one past midnight, and drops one without a start", () => {
    const entries = toEntries(
      [
        { id: "a", summary: "Pouť", start: { date: "2026-10-07" }, end: {} },
        { id: "t", summary: "Adorace", start: { dateTime: "2026-10-09T20:00:00+02:00" }, end: {} },
        {
          id: "n",
          summary: "Noc kostelů",
          start: { dateTime: "2026-10-09T20:00:00+02:00" },
          end: { dateTime: "2026-10-10T01:00:00+02:00" },
        },
        { id: "x", summary: "Bez začátku", start: {}, end: {} },
      ],
      "events",
      pages,
    );
    expect(entries).toEqual([
      { id: "a", calendar: "events", title: "Pouť", date: "2026-10-07" },
      { id: "t", calendar: "events", title: "Adorace", date: "2026-10-09", time: "20:00" },
      { id: "n", calendar: "events", title: "Noc kostelů", date: "2026-10-09", time: "20:00", end: "2026-10-10" },
    ]);
  });

  it("links an Události event to the first built page in its description", () => {
    const event = (id: string, description?: string) => ({
      id,
      description,
      start: { date: "2026-10-04" },
      end: { date: "2026-10-05" },
    });
    const href = (calendar: "events" | "services", ...events: ReturnType<typeof event>[]) =>
      toEntries(events, calendar, pages).map((e) => e.href);
    expect(
      href(
        "events",
        event("a", "https://farakurim.cz/aktuality/hody/"),
        event("b", "/aktuality/neni-postaveno/ a /aktuality/hody/"),
        event("c", "https://farakurim.cz/aktuality/neni-postaveno/"),
        event("d"),
      ),
    ).toEqual(["/aktuality/hody/", "/aktuality/hody/", undefined, undefined]);
    // Bohoslužby events never link.
    expect(href("services", event("a", "https://farakurim.cz/aktuality/hody/"))).toEqual([undefined]);
  });

  it('turns the title prefix "Zrušeno: " into the cancelled status', () => {
    const day = { start: { date: "2026-10-16" }, end: { date: "2026-10-17" } };
    const entries = toEntries(
      [
        { id: "a", summary: "Zrušeno: Přednáška o Turínském plátně", ...day },
        { id: "b", summary: "zrušeno:Drakiáda", ...day },
        { id: "c", summary: "Přednáška (zrušeno)", ...day },
      ],
      "events",
      pages,
    );
    expect(entries.map((e) => [e.title, e.cancelled])).toEqual([
      ["Přednáška o Turínském plátně", true],
      ["Drakiáda", true],
      ["Přednáška (zrušeno)", undefined],
    ]);
  });

  it('turns the title prefix "Přesunuto: " into the moved status, taking off where it comes from', () => {
    expect(parseTitle("Přesunuto: Mše svatá v Kuřimi (z 9:30)")).toEqual({
      title: "Mše svatá v Kuřimi",
      cancelled: false,
      changed: false,
      moved: true,
      movedFrom: "z 9:30",
    });
    expect(parseTitle("Přesunuto: Koncert (ze soboty 17. 10.)")).toMatchObject({
      title: "Koncert",
      moved: true,
      movedFrom: "ze soboty 17. 10.",
    });
    expect(parseTitle("přesunuto:Mše svatá v Kuřimi")).toEqual({
      title: "Mše svatá v Kuřimi",
      cancelled: false,
      changed: false,
      moved: true,
    });
    // only a moved title loses its "(z …)", and only a bracket starting with z or ze
    expect(parseTitle("Změna: Mše svatá (z 9:30)")).toMatchObject({ title: "Mše svatá (z 9:30)", moved: false });
    expect(parseTitle("Mše svatá (z 9:30)")).toMatchObject({ title: "Mše svatá (z 9:30)", moved: false });
    expect(parseTitle("Přesunuto: Koncert (Sokolovna)")).toEqual({
      title: "Koncert (Sokolovna)",
      cancelled: false,
      changed: false,
      moved: true,
    });
    const day = { start: { dateTime: "2026-12-07T07:00:00+01:00" }, end: { dateTime: "2026-12-07T08:00:00+01:00" } };
    const [entry] = toEntries([{ id: "m", summary: "Přesunuto: Mše svatá v Kuřimi (z 8:00)", ...day }], "services", []);
    expect(entry).toMatchObject({ title: "Mše svatá v Kuřimi", moved: true, movedFrom: "z 8:00", time: "7:00" });
    expect(entry.changed).toBeUndefined();
    expect(entry.cancelled).toBeUndefined();
  });

  it("reads back every status prefix the syncs write, in any case", () => {
    for (const status of ["cancelled", "changed", "moved"] as const) {
      const written = parseTitle(statusTitle(status, "Farní den"));
      expect(written).toEqual({
        title: "Farní den",
        cancelled: status === "cancelled",
        changed: status === "changed",
        moved: status === "moved",
      });
      expect(parseTitle(statusTitle(status, "Farní den").toUpperCase().replace(": ", " :"))).toMatchObject({
        title: "FARNÍ DEN",
        [status]: true,
      });
    }
    expect(statusTitle("cancelled", "Farní den")).toBe("Zrušeno: Farní den");
  });

  it("reads back what movedTitle writes", () => {
    for (const [title, from] of [
      ["Mše svatá v Kuřimi", "z 9:30"],
      ["Mše svatá v Kuřimi", "ze 7:00"],
      ["Koncert (Sokolovna)", "ze soboty 17. 10."],
      ["Pouť", "z pátku 16. 10."],
      ["Mše svatá v Jinačovicích", undefined],
    ] as const) {
      expect(parseTitle(movedTitle(title, from))).toEqual({
        title,
        cancelled: false,
        changed: false,
        moved: true,
        ...(from && { movedFrom: from }),
      });
    }
    expect(movedTitle("Koncert", "ze soboty 17. 10.")).toBe("Přesunuto: Koncert (ze soboty 17. 10.)");
  });

  it("labels the pill with where it comes from, or only přesunuto when compact or not known", () => {
    expect(movedLabel("z 8:00")).toBe("přesunuto z 8:00");
    expect(movedLabel("ze soboty 17. 10.")).toBe("přesunuto ze soboty 17. 10.");
    expect(movedLabel("ze soboty 17. 10.", true)).toBe("přesunuto");
    expect(movedLabel()).toBe("přesunuto");
  });

  it('turns the title prefix "Změna: " into the changed status', () => {
    expect(parseTitle("Změna: Mše svatá v Kuřimi")).toEqual({
      title: "Mše svatá v Kuřimi",
      cancelled: false,
      changed: true,
      moved: false,
    });
    expect(parseTitle("změna:Adorace v Kuřimi").changed).toBe(true);
    expect(parseTitle("Zrušeno: Mše svatá v Kuřimi")).toEqual({
      title: "Mše svatá v Kuřimi",
      cancelled: true,
      changed: false,
      moved: false,
    });
    expect(parseTitle("Mše svatá (změna)").changed).toBe(false);
    const day = { start: { date: "2026-10-16" }, end: { date: "2026-10-17" } };
    const entries = toEntries(
      [
        { id: "a", summary: "Změna: Mše svatá v Kuřimi", ...day },
        { id: "b", summary: "Mše svatá v Kuřimi", ...day },
      ],
      "services",
      pages,
    );
    expect(entries.map((e) => [e.title, e.changed])).toEqual([
      ["Mše svatá v Kuřimi", true],
      ["Mše svatá v Kuřimi", undefined],
    ]);
  });

  it("drops cancelled instances", () => {
    expect(toEntries([{ id: "x", status: "cancelled", start: {}, end: {} }], "services", pages)).toEqual([]);
  });
});

describe("fetchGoogleCalendar", () => {
  const range = { from: "2026-10-01", to: "2026-10-31" };
  const item = (id: string) => ({ id, start: { date: "2026-10-04" }, end: { date: "2026-10-05" } });

  /** Answers each request with the next of `pages` and records the page tokens asked for. */
  function stubFetch(...pages: { status?: number; body?: unknown }[]) {
    const tokens: (string | null)[] = [];
    const fetch = vi.fn(async (url: string) => {
      tokens.push(new URL(url).searchParams.get("pageToken"));
      const { status = 200, body = {} } = pages[tokens.length - 1];
      return jsonResponse(body, status);
    });
    vi.stubGlobal("fetch", fetch);
    return tokens;
  }

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("follows the result pages and joins their events", async () => {
    const tokens = stubFetch(
      { body: { items: [item("a"), item("b")], nextPageToken: "p2" } },
      { body: { items: [item("c")], nextPageToken: "p3" } },
      { body: { items: [] } },
    );
    const events = await fetchGoogleCalendar("cal", "KEY", range);
    expect(events.map((e) => e.id)).toEqual(["a", "b", "c"]);
    expect(tokens).toEqual([null, "p2", "p3"]);
  });

  it("throws when the API fails, also on a later page", async () => {
    stubFetch({ status: 403 });
    await expect(fetchGoogleCalendar("cal", "KEY", range)).rejects.toThrow("Google Calendar cal: HTTP 403");

    stubFetch({ body: { items: [item("a")], nextPageToken: "p2" } }, { status: 500 });
    await expect(fetchGoogleCalendar("cal", "KEY", range)).rejects.toThrow("HTTP 500");
  });

  it("throws when the answer is not a result page", async () => {
    stubFetch({ body: { items: "nothing" } });
    await expect(fetchGoogleCalendar("cal", "KEY", range)).rejects.toThrow();
  });

  it("passes the options and init to every page, without a key when there is none", async () => {
    stubFetch({ body: { items: [], nextPageToken: "p2" } }, { body: { items: [] } });
    const init = { headers: { Authorization: "Bearer T" } };
    await fetchGoogleCalendar("cal", undefined, range, init, { singleEvents: false, showDeleted: true });
    const calls = vi.mocked(fetch).mock.calls as unknown as [string, RequestInit][];
    expect(calls).toHaveLength(2);
    for (const [url, sent] of calls) {
      const params = new URL(url).searchParams;
      expect([params.get("key"), params.get("singleEvents"), params.get("showDeleted")]).toEqual([
        null,
        "false",
        "true",
      ]);
      expect(sent).toBe(init);
    }
  });
});

describe("readCalendars", () => {
  const range = { from: "2026-10-01", to: "2026-10-31" };

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("reads every calendar with the init and gives the entries of each under its id", async () => {
    const fetch = vi.fn(async (url: string) => {
      const id = decodeURIComponent(new URL(url).pathname.split("/")[4]);
      return jsonResponse({ items: [{ id, summary: id, start: { date: "2026-10-04" }, end: { date: "2026-10-05" } }] });
    });
    vi.stubGlobal("fetch", fetch);
    const init = refererInit("https://farakurim.cz");
    const calendars = { services: { googleId: "s@g" }, events: { googleId: "e@g" } };
    const entries = await readCalendars(calendars, "KEY", range, [], init);
    expect(entries.map((e) => [e.calendar, e.title])).toEqual([
      ["services", "s@g"],
      ["events", "e@g"],
    ]);
    for (const [, sent] of fetch.mock.calls as unknown as [string, RequestInit][]) expect(sent).toBe(init);
  });
});

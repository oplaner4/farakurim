import { describe, expect, it } from "vitest";
import { places } from "@/content/masses";
import { venues } from "@/content/loaders/venues";
import { venueLocation } from "@/lib/shared/venues";
import type { GoogleEvent } from "@/lib/calendar/google-calendar";
import type { ServiceSheetRecord } from "@/content/types/services";
import { massRow, sundayMasses } from "@/test/fixtures";
import { isOwned, planServices, type ServicesPlan } from "./services-plan";
import {
  desiredServices,
  SERVICES_URL,
  serviceEventId,
  type DesiredService,
  type ServicesContent,
} from "./services-desired";

const NOW = new Date("2026-10-24T08:00:00Z");
const DESCRIPTION = `Pořad bohoslužeb: ${SERVICES_URL}`;

/** The desired Mass in Kuřim at `time` (a Prague hour) on `date`. */
const service = (date: string, hour: number, place: "kurim" | "moravske-kninice" = "kurim"): DesiredService => {
  const time = `${hour}:00`;
  const at = (h: number) => ({
    dateTime: `${date}T${String(h).padStart(2, "0")}:00:00+01:00`,
    timeZone: "Europe/Prague",
  });
  return {
    googleId: serviceEventId(date, time, place),
    date,
    time,
    place,
    status: "regular",
    body: {
      summary: `Mše svatá ${places[place].locative}`,
      location: venueLocation(venues[places[place].venue]),
      description: DESCRIPTION,
      start: at(hour),
      end: at(hour + 1),
    },
  };
};

/** The Google event the sync writes for `desired`. */
const written = (desired: DesiredService, fields: Partial<GoogleEvent> = {}): GoogleEvent => ({
  id: desired.googleId,
  ...desired.body,
  start: { dateTime: desired.body.start.dateTime },
  end: { dateTime: desired.body.end.dateTime },
  ...fields,
});

const hand = (id: string, hour: number, fields: Partial<GoogleEvent> = {}): GoogleEvent => ({
  id,
  summary: "Mše svatá",
  start: { dateTime: `2026-10-25T${String(hour).padStart(2, "0")}:00:00+01:00` },
  end: { dateTime: `2026-10-25T${String(hour + 1).padStart(2, "0")}:00:00+01:00` },
  ...fields,
});

const sunday = service("2026-10-25", 9);

describe("isOwned", () => {
  it("finds the marker in plain text and in an HTML description", () => {
    const e = written(sunday);
    expect(isOwned(e)).toBe(true);
    expect(isOwned({ ...e, description: `<a href="${SERVICES_URL}">Pořad bohoslužeb</a>` })).toBe(true);
    expect(isOwned({ ...e, description: "Něco jiného" })).toBe(false);
    expect(isOwned({ ...e, description: undefined })).toBe(false);
  });
});

describe("planServices", () => {
  it("changes nothing for an owned event in line, even in another offset", () => {
    const e = written(sunday, {
      start: { dateTime: "2026-10-25T08:00:00Z" },
      end: { dateTime: "2026-10-25T09:00:00Z" },
    });
    expect(planServices([sunday], [e], NOW)).toEqual({ changes: [], reports: [] });
  });

  it("updates the start and end of an owned event with another start", () => {
    const e = written(sunday, {
      start: { dateTime: "2026-10-25T10:00:00+01:00" },
      end: { dateTime: "2026-10-25T11:00:00+01:00" },
    });
    const { changes } = planServices([sunday], [e], NOW);
    expect(changes).toHaveLength(1);
    expect(changes[0]).toMatchObject({ kind: "update", claim: false, fields: ["start", "end"], target: e });
  });

  it("adds a service no event holds", () => {
    expect(planServices([sunday], [], NOW)).toEqual({ changes: [{ kind: "add", desired: sunday }], reports: [] });
  });

  it("restores a service deleted by hand", () => {
    const e: GoogleEvent = { id: sunday.googleId, status: "cancelled", start: {}, end: {} };
    expect(planServices([sunday], [e], NOW).changes).toEqual([{ kind: "restore", desired: sunday, target: e }]);
  });

  it("deletes an owned event no service wants after now, and leaves one before now", () => {
    const later = written(service("2026-10-26", 18));
    const earlier = written(service("2026-10-20", 18));
    const { changes } = planServices([sunday], [later, earlier, written(sunday)], NOW);
    expect(changes).toEqual([{ kind: "delete", target: later }]);
  });

  it("leaves a service that starts at or before now alone", () => {
    const early = service("2026-10-24", 8); // 8:00 Prague is 07:00Z, before NOW
    const stale = written(early, { summary: "Old" });
    expect(planServices([early], [], NOW)).toEqual({ changes: [], reports: [] });
    expect(planServices([early], [stale], NOW).changes).toEqual([]);
    const gone: GoogleEvent = { id: early.googleId, status: "cancelled", start: {}, end: {} };
    expect(planServices([early], [gone], NOW).changes).toEqual([]);
  });

  it("matches an owned event with another id by date, start and church", () => {
    const e = written(sunday, { id: "claimedbefore", summary: "Mše svatá" });
    const { changes } = planServices([sunday], [e], NOW);
    expect(changes[0]).toMatchObject({ kind: "update", claim: false, fields: ["summary"], target: e });
  });

  it("claims the only unmarked single event at the time naming the church", () => {
    const e = hand("manual", 9, { location: "Kostel sv. Maří Magdalény, Kuřim", summary: "Modlitba" });
    const { changes, reports } = planServices([sunday], [e], NOW);
    expect(changes).toHaveLength(1);
    expect(changes[0]).toMatchObject({ kind: "update", claim: true, target: e });
    expect(changes[0].kind === "update" && changes[0].fields).toContain("description");
    expect(reports).toEqual([]);
  });

  it("claims an event by its title when it has no location", () => {
    const knin = service("2026-10-25", 11, "moravske-kninice");
    const e = hand("manual", 11, { summary: "Mše svatá v Moravských Knínicích" });
    expect(planServices([knin], [e], NOW).changes[0]).toMatchObject({ kind: "update", claim: true, target: e });
  });

  it("adds and reports when two unmarked single events could be claimed", () => {
    const a = hand("a", 9, { location: "Kuřim" });
    const b = hand("b", 9, { location: "Kuřim" });
    expect(planServices([sunday], [a, b], NOW)).toEqual({
      changes: [{ kind: "add", desired: sunday }],
      reports: [{ kind: "duplicate", desired: sunday, events: [a, b] }],
    });
  });

  it("never claims an occurrence of a repeating event: adds and reports", () => {
    const e = hand("occurrence", 9, { location: "Kuřim", recurringEventId: "series" });
    expect(planServices([sunday], [e], NOW)).toEqual({
      changes: [{ kind: "add", desired: sunday }],
      reports: [{ kind: "duplicate", desired: sunday, events: [e] }],
    });
  });

  it("reports a repeating occurrence beside a claimed single event", () => {
    const single = hand("single", 9, { location: "Kuřim" });
    const occurrence = hand("occurrence", 9, { location: "Kuřim", recurringEventId: "series" });
    const plan = planServices([sunday], [single, occurrence], NOW);
    expect(plan.changes[0]).toMatchObject({ kind: "update", claim: true, target: single });
    expect(plan.reports).toEqual([{ kind: "duplicate", desired: sunday, events: [occurrence] }]);
  });

  it("leaves an unmarked event at another time alone, without a report", () => {
    const e = hand("other", 15, { location: "Kuřim" });
    expect(planServices([sunday], [e], NOW)).toEqual({ changes: [{ kind: "add", desired: sunday }], reports: [] });
  });

  it("ignores a cancelled unmarked event", () => {
    const e = hand("gone", 9, { location: "Kuřim", status: "cancelled" });
    expect(planServices([sunday], [e], NOW)).toEqual({ changes: [{ kind: "add", desired: sunday }], reports: [] });
  });

  it("claims an event once", () => {
    const twin: DesiredService = { ...service("2026-10-25", 9), googleId: "twin" };
    const e = hand("manual", 9, { location: "Kuřim" });
    const { changes } = planServices([sunday, twin], [e], NOW);
    expect(changes.map((c) => c.kind)).toEqual(["update", "add"]);
  });

  it("reports an unmarked repeating occurrence beside an owned event", () => {
    const owned = written(sunday);
    const occurrence = hand("occurrence", 9, { location: "Kuřim", recurringEventId: "series" });
    expect(planServices([sunday], [owned, occurrence], NOW)).toEqual({
      changes: [],
      reports: [{ kind: "duplicate", desired: sunday, events: [occurrence] }],
    });
  });

  it("reports an unmarked single event beside a restored one", () => {
    const gone: GoogleEvent = { id: sunday.googleId, status: "cancelled", start: {}, end: {} };
    const single = hand("single", 9, { location: "Kuřim" });
    const plan = planServices([sunday], [gone, single], NOW);
    expect(plan.changes).toEqual([{ kind: "restore", desired: sunday, target: gone }]);
    expect(plan.reports).toEqual([{ kind: "duplicate", desired: sunday, events: [single] }]);
  });

  it("does not take the villages' postal address for Kuřim", () => {
    const knin = service("2026-10-25", 9, "moravske-kninice");
    for (const location of [
      "Kostel svaté Markéty, 386, 664 34 Moravské Knínice-Kuřim, Česko",
      "Jinačovice, 664 34 Jinačovice-Kuřim, Česko",
    ]) {
      const e = hand("village", 9, { location });
      expect(planServices([sunday], [e], NOW)).toEqual({ changes: [{ kind: "add", desired: sunday }], reports: [] });
    }
    const e = hand("village", 9, { location: "Kostel svaté Markéty, 386, 664 34 Moravské Knínice-Kuřim, Česko" });
    expect(planServices([knin], [e], NOW).changes[0]).toMatchObject({ kind: "update", claim: true, target: e });
  });

  it("claims an unmarked event holding the desired id", () => {
    const e = written(sunday, { description: "Ručně", summary: "Mše" });
    const { changes } = planServices([sunday], [e], NOW);
    expect(changes).toHaveLength(1);
    expect(changes[0]).toMatchObject({ kind: "update", claim: true, target: e });
    expect(changes[0].kind === "update" && changes[0].fields).toEqual(["summary", "description"]);
  });
});

describe("planServices with a moved mass", () => {
  const DATE = "2026-11-01";
  /** The services of the Sunday with Kuřim's masses at `kurim` and the 11:00 in Moravské Knínice. */
  const desired = (...kurim: string[]): DesiredService[] => {
    const sheet: ServiceSheetRecord = {
      validFrom: DATE,
      validTo: DATE,
      days: [{ date: DATE, rows: [...kurim.map((time) => massRow(time)), massRow("11:00", "moravske-kninice")] }],
      announcements: [],
    };
    const content: ServicesContent = { regular: sundayMasses, sheets: [sheet], later: [], places, venues };
    return desiredServices(content, { from: DATE, to: DATE });
  };

  /** The calendar after `plan` was written to it. */
  const applied = (calendar: GoogleEvent[], plan: ServicesPlan): GoogleEvent[] =>
    plan.changes.reduce((events, change) => {
      switch (change.kind) {
        case "add":
          return [...events, written(change.desired)];
        case "restore":
          return events.map((e) => (e.id === change.target.id ? written(change.desired) : e));
        case "update":
          return events.map((e) => (e.id === change.target.id ? { ...e, ...change.body } : e));
        case "delete":
          return events.map((e) => (e.id === change.target.id ? { ...e, status: "cancelled" } : e));
      }
    }, calendar);

  /** Plans `wanted` against `calendar`, writes it and checks that a second run has nothing to do. */
  const sync = (wanted: DesiredService[], calendar: GoogleEvent[], now = NOW) => {
    const plan = planServices(wanted, calendar, now);
    const after = applied(calendar, plan);
    expect(planServices(wanted, after, now)).toEqual({ changes: [], reports: [] });
    return { plan, after };
  };

  const idOf = (time: string) => serviceEventId(DATE, time, "kurim");
  const live = (events: GoogleEvent[]) => events.filter((e) => e.status !== "cancelled");

  it("moves the cancelled event of the old pair and deletes the changed one, once", () => {
    const before = desired("8:00", "10:30", "18:00"); // not clear: a cancelled 9:30 and two changes
    const calendar = before.map((service) => written(service));
    const { plan, after } = sync(desired("8:00", "10:30"), calendar);
    expect(plan.changes).toEqual([
      expect.objectContaining({
        kind: "update",
        target: expect.objectContaining({ id: idOf("9:30") }),
        fields: ["summary", "description", "start", "end"],
      }),
      { kind: "delete", target: expect.objectContaining({ id: idOf("10:30") }) },
      { kind: "delete", target: expect.objectContaining({ id: idOf("18:00") }) },
    ]);
    const moved = after.find((e) => e.id === idOf("9:30"));
    expect(moved?.summary).toBe("Přesunuto: Mše svatá v Kuřimi (z 9:30)");
    expect(moved?.start.dateTime).toBe("2026-11-01T10:30:00+01:00");
    expect(live(after).map((e) => e.summary)).toEqual([
      "Mše svatá v Kuřimi",
      "Přesunuto: Mše svatá v Kuřimi (z 9:30)",
      "Mše svatá v Moravských Knínicích",
    ]);
  });

  it("moves the regular event and back when the move is withdrawn", () => {
    const regularDay = desired("8:00", "9:30").map((service) => written(service));
    const { plan, after } = sync(desired("8:00", "10:30"), regularDay);
    expect(plan.changes).toEqual([
      expect.objectContaining({ kind: "update", target: expect.objectContaining({ id: idOf("9:30") }) }),
    ]);
    const { plan: back, after: restored } = sync(desired("8:00", "9:30"), after);
    expect(back.changes).toEqual([
      expect.objectContaining({ kind: "update", target: expect.objectContaining({ id: idOf("9:30") }) }),
    ]);
    // the update also writes the time zone the sync gives every start and end
    const shown = (e: GoogleEvent) => [e.id, e.summary, e.description, e.start.dateTime, e.end.dateTime];
    expect(restored.map(shown)).toEqual(regularDay.map(shown));
  });

  it("moves the event again to a new time, and back to a cancelled one when the move stops being clear", () => {
    const { after } = sync(desired("8:00", "10:30"), []);
    const { plan, after: again } = sync(desired("8:00", "11:00"), after);
    expect(plan.changes).toEqual([
      expect.objectContaining({ kind: "update", target: expect.objectContaining({ id: idOf("9:30") }) }),
    ]);
    expect(again.find((e) => e.id === idOf("9:30"))?.summary).toBe("Přesunuto: Mše svatá v Kuřimi (z 9:30)");
    const { after: unclear } = sync(desired("8:00", "10:30", "18:00"), again);
    expect(live(unclear).map((e) => [e.summary, e.start.dateTime?.slice(11, 16)])).toEqual([
      ["Mše svatá v Kuřimi", "08:00"],
      ["Zrušeno: Mše svatá v Kuřimi", "09:30"],
      ["Mše svatá v Moravských Knínicích", "11:00"],
      ["Změna: Mše svatá v Kuřimi", "10:30"],
      ["Změna: Mše svatá v Kuřimi", "18:00"],
    ]);
  });

  it("moves a mass moved earlier while its regular time is ahead, and leaves it once both are over", () => {
    const regularDay = desired("8:00", "9:30").map((service) => written(service));
    const earlier = desired("7:30", "8:00");
    const between = new Date("2026-11-01T08:00:00Z"); // 9:00 in Prague: after 7:30, before 9:30
    const { plan } = sync(earlier, regularDay, between);
    expect(plan.changes).toEqual([
      expect.objectContaining({ kind: "update", target: expect.objectContaining({ id: idOf("9:30") }) }),
    ]);
    const after = new Date("2026-11-01T09:00:00Z"); // 10:00 in Prague
    expect(planServices(earlier, regularDay, after).changes).toEqual([]);
  });
});

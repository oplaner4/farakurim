import { describe, expect, it } from "vitest";
import type { CampRegistration } from "@/content/types/camp";
import { pragueDateTime } from "@/lib/shared/prague";
import { campDay, campLead, campLength, campSpan, occupancy, registrationState, registrationSummary } from "./page";

const at = (date: string, time = "12:00") => pragueDateTime(date, time).getTime();

describe("registrationState", () => {
  const registration: CampRegistration = {
    opens: "2027-03-01",
    opensAt: "18:00",
    closes: "2027-05-31",
    form: "https://forms.gle/x",
  };
  const state = (now: number, change: Partial<CampRegistration> = {}) =>
    registrationState({ ...registration, ...change }, now);

  it("opens at its time and closes after its last day", () => {
    expect(state(at("2027-03-01", "17:59"))).toBe("soon");
    expect(state(at("2027-03-01", "18:00"))).toBe("open");
    expect(state(at("2027-05-31", "23:59"))).toBe("open");
    expect(state(at("2027-06-01", "0:00"))).toBe("closed");
  });

  it("opens at midnight without a time", () => {
    expect(state(at("2027-03-01", "0:00"), { opensAt: undefined })).toBe("open");
  });

  it("follows the free places while it is open", () => {
    const now = at("2027-04-01");
    expect(state(now, { freePlaces: 5 })).toBe("open");
    expect(state(now, { freePlaces: 4 })).toBe("last");
    expect(state(now, { freePlaces: 0 })).toBe("full");
    expect(state(at("2027-02-01"), { freePlaces: 0 })).toBe("soon");
    expect(state(at("2027-06-01"), { freePlaces: 0 })).toBe("closed");
  });

  it("stays soon without a form", () => {
    expect(state(at("2027-04-01"), { form: undefined })).toBe("soon");
  });

  it("is summed up for O táboru", () => {
    expect(registrationSummary(registration, "soon")).toBe("od 1. 3. 2027");
    expect(registrationSummary(registration, "open")).toBe("otevřeny do 31. 5. 2027");
  });
});

describe("the camp's texts", () => {
  it("writes its days and length", () => {
    expect(campDay("2027-07-04")).toBe("ne 4. 7. 2027");
    expect(campSpan("2027-07-04", "2027-07-10")).toBe("ne 4. 7. – so 10. 7. 2027");
    expect(campLength("2027-07-04", "2027-07-10")).toBe("7 dní, 6 nocí");
    expect(campLength("2027-07-04", "2027-07-06")).toBe("3 dny, 2 noci");
  });

  it("leaves an unknown theme out of the lead", () => {
    const camp = { start: "2027-07-04", end: "2027-07-10", place: { name: "Staré Hutě" } };
    expect(campLead(camp)).toBe("4.–10. 7. 2027 · Staré Hutě");
    expect(campLead({ ...camp, theme: "Piráti" })).toBe("Piráti · 4.–10. 7. 2027 · Staré Hutě");
  });

  it("counts how full it is", () => {
    expect(occupancy(12, 40)).toBe(70);
    expect(occupancy(3, 40)).toBe(93);
  });
});

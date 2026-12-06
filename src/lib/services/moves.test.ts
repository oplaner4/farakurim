import { describe, expect, it } from "vitest";
import type { ServiceEntry } from "@/content/types/services";
import { isMovedAway, movedLabel, moveTo, serviceMoves } from "./moves";

const kurim = (time: string, title?: string): ServiceEntry => ({ time, place: "kurim", ...(title && { title }) });
const knin = (time: string): ServiceEntry => ({ time, place: "moravske-kninice" });

const sunday = [kurim("8:00"), kurim("9:30"), knin("11:00")];

describe("serviceMoves", () => {
  it("pairs the only dropped regular mass with the only added one of the church", () => {
    expect(serviceMoves(sunday, [kurim("8:00"), kurim("10:30"), knin("11:00")])).toEqual([
      { place: "kurim", time: "10:30", movedFrom: "9:30" },
    ]);
  });

  it("finds a move in each church on its own", () => {
    expect(serviceMoves(sunday, [kurim("8:00"), kurim("10:30"), knin("10:00")])).toEqual([
      { place: "kurim", time: "10:30", movedFrom: "9:30" },
      { place: "moravske-kninice", time: "10:00", movedFrom: "11:00" },
    ]);
  });

  it("finds no move on a regular day", () => {
    expect(serviceMoves(sunday, sunday)).toEqual([]);
  });

  it("finds no move for a dropped mass without an added one, or an added one without a dropped one", () => {
    expect(serviceMoves(sunday, [kurim("8:00"), knin("11:00")])).toEqual([]);
    expect(serviceMoves(sunday, [...sunday, kurim("18:00")])).toEqual([]);
  });

  it("finds no move when two masses are dropped or added in the church", () => {
    expect(serviceMoves(sunday, [kurim("10:00"), knin("11:00")])).toEqual([]);
    expect(serviceMoves(sunday, [kurim("8:00"), kurim("10:00"), kurim("18:00"), knin("11:00")])).toEqual([]);
  });

  it("takes two identical rows for one added mass", () => {
    expect(serviceMoves(sunday, [kurim("8:00"), kurim("10:30"), kurim("10:30"), knin("11:00")])).toEqual([
      { place: "kurim", time: "10:30", movedFrom: "9:30" },
    ]);
  });

  it("finds no move to another church", () => {
    expect(
      serviceMoves(sunday, [kurim("8:00"), kurim("9:30"), knin("11:00"), { time: "18:00", place: "jinacovice" }]),
    ).toEqual([]);
    expect(serviceMoves(sunday, [kurim("8:00"), knin("11:00"), knin("9:30")])).toEqual([]);
  });

  it("moves a mass up to 3 hours either way, as the hody swap of the churches", () => {
    expect(serviceMoves(sunday, [kurim("8:00"), kurim("9:30"), knin("8:00")])).toEqual([
      { place: "moravske-kninice", time: "8:00", movedFrom: "11:00" },
    ]);
    expect(serviceMoves(sunday, [kurim("8:00"), kurim("12:30"), knin("11:00")])).toEqual([
      { place: "kurim", time: "12:30", movedFrom: "9:30" },
    ]);
  });

  it("finds no move more than 3 hours away: the feasts' own times and an evening mass held in the morning", () => {
    // 24. 12. 2023 (a Sunday): the midnight mass instead of the 9:30
    expect(serviceMoves(sunday, [kurim("8:00"), kurim("22:00"), knin("11:00")])).toEqual([]);
    // 24. 12. 2026 (a Thursday): 18:00 to 22:00
    expect(serviceMoves([kurim("18:00")], [kurim("22:00")])).toEqual([]);
    // the Easter Vigil on a first Saturday
    expect(serviceMoves([kurim("8:00")], [kurim("20:00")])).toEqual([]);
    expect(serviceMoves(sunday, [kurim("8:00"), kurim("12:45"), knin("11:00")])).toEqual([]);
    expect(serviceMoves([kurim("18:00")], [kurim("8:00")])).toEqual([]);
  });

  it("leaves the titled services out", () => {
    const thursday = [kurim("17:30", "Adorace"), kurim("18:00")];
    expect(serviceMoves(thursday, [kurim("17:00", "Adorace"), kurim("18:00")])).toEqual([]);
    expect(serviceMoves(thursday, [kurim("17:30", "Adorace"), kurim("19:00", "Adorace")])).toEqual([]);
  });

  it("keeps a slot that a service with another title holds", () => {
    expect(serviceMoves(sunday, [kurim("8:00"), kurim("9:30", "Adorace"), kurim("10:30"), knin("11:00")])).toEqual([]);
  });
});

describe("moveTo and isMovedAway", () => {
  const moves = serviceMoves(sunday, [kurim("8:00"), kurim("10:30"), knin("11:00")]);

  it("finds the move of the mass at its new time", () => {
    expect(moveTo(moves, kurim("10:30"))).toEqual({ place: "kurim", time: "10:30", movedFrom: "9:30" });
    expect(moveTo(moves, kurim("8:00"))).toBeUndefined();
    expect(moveTo(moves, kurim("10:30", "Adorace"))).toBeUndefined();
  });

  it("tells the regular mass moved away", () => {
    expect(isMovedAway(moves, kurim("9:30"))).toBe(true);
    expect(isMovedAway(moves, kurim("8:00"))).toBe(false);
    expect(isMovedAway(moves, kurim("9:30", "Adorace"))).toBe(false);
  });
});

describe("movedLabel", () => {
  it("names the regular time after z or ze", () => {
    expect([movedLabel("8:00"), movedLabel("7:00"), movedLabel("17:30"), movedLabel()]).toEqual([
      "přesunuto z 8:00",
      "přesunuto ze 7:00",
      "přesunuto ze 17:30",
      "přesunuto",
    ]);
  });
});

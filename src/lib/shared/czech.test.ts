import { describe, expect, it } from "vitest";
import {
  atClockTime,
  fromClockTime,
  eventCount,
  foundCount,
  eventDateBlock,
  fileType,
  formatCompactDate,
  formatCzk,
  formatDateRange,
  formatEventDate,
  formatEventWhen,
  formatFileSize,
  formatFromWeekdayDate,
  onWeekday,
  formatLongDate,
  formatMonthYear,
  formatPercent,
  formatShortDates,
  formatTimes,
  formatWeekdayDate,
  plural,
  relativeDayName,
} from "./czech";

describe("eventCount", () => {
  it.each([
    ["Nalezen", 1, undefined, "Nalezena jedna akce"],
    ["Nalezen", 2, undefined, "Nalezeny 2 akce"],
    ["Nalezen", 4, undefined, "Nalezeny 4 akce"],
    ["Nalezen", 5, undefined, "Nalezeno 5 akcí"],
    ["Nalezen", 0, undefined, "Nalezeno 0 akcí"],
    ["Zobrazen", 3, undefined, "Zobrazeny 3 akce"],
    ["Zobrazen", 21, undefined, "Zobrazeno 21 akcí"],
    ["Zobrazen", 20, 34, "Zobrazeno 20 z 34 akcí"],
  ] as const)("%s %i (z %s) → %s", (verb, n, of, expected) => {
    expect(eventCount(verb, n, of)).toBe(expected);
  });
});

describe("foundCount", () => {
  it.each([
    [3, 3, undefined, "Nalezeny 3 akce"],
    [1, 1, "2024", "Nalezena jedna akce v roce 2024"],
    [0, 0, "2024", "Nalezeno 0 akcí v roce 2024"],
    [25, 20, undefined, "Nalezeno 25 akcí, zobrazeno prvních 20"],
    [45, 40, "2026", "Nalezeno 45 akcí v roce 2026, zobrazeno prvních 40"],
  ] as const)("%i (shown %i, year %s) → %s", (total, shown, year, expected) => {
    expect(foundCount(total, shown, year)).toBe(expected);
  });
});

describe("plural", () => {
  const forms: [string, string, string] = ["den", "dny", "dní"];
  it.each([
    [0, "dní"],
    [1, "den"],
    [2, "dny"],
    [4, "dny"],
    [5, "dní"],
    [21, "dní"],
  ])("%i → %s", (n, expected) => {
    expect(plural(n, forms)).toBe(expected);
  });
});

describe("date formatting", () => {
  it("formats long, weekday and range dates", () => {
    expect(formatLongDate("2026-09-20")).toBe("20. září 2026");
    expect(formatWeekdayDate("2026-10-04")).toBe("Ne 4. 10.");
    expect(formatDateRange("2026-09-27", "2026-10-04")).toBe("27. 9. – 4. 10. 2026");
  });

  it("formats single-day, same-month and cross-month events", () => {
    expect(formatEventDate("2026-10-07")).toEqual({ days: "7.", months: "října", label: "7. října", isRange: false });
    expect(formatEventDate("2026-10-02", "2026-10-04")).toEqual({
      days: "2.–4.",
      months: "října",
      label: "2.–4. října",
      isRange: true,
    });
    expect(formatEventDate("2026-09-30", "2026-10-02").label).toBe("30. září – 2. října");
  });
});

describe("formatTimes", () => {
  it("writes a start time, or a range with an en dash", () => {
    expect(formatTimes({ startTime: "9:30" })).toBe("9:30");
    expect(formatTimes({ startTime: "18:00", endTime: "20:30" })).toBe("18:00–20:30");
    expect(formatTimes({})).toBeUndefined();
  });
});

describe("event formatting", () => {
  const base = { id: "x", title: "x", place: "x", text: "x" };

  it("writes single days, ranges and times", () => {
    expect(formatEventWhen({ ...base, start: "2026-10-25", startTime: "9:30" })).toEqual({
      date: "neděle 25. 10. 2026",
      time: "9:30",
    });
    expect(formatEventWhen({ ...base, start: "2026-10-25", startTime: "18:00", endTime: "20:30" }).time).toBe(
      "18:00–20:30",
    );
    expect(formatEventWhen({ ...base, start: "2026-10-18" }, { longMonth: true }).date).toBe("neděle 18. října 2026");
    expect(formatEventWhen({ ...base, start: "2026-10-02", end: "2026-10-04" }).date).toBe(
      "pátek 2. – neděle 4. 10. 2026",
    );
    expect(formatEventWhen({ ...base, start: "2026-10-30", end: "2026-11-01" }).date).toBe(
      "pátek 30. 10. – neděle 1. 11. 2026",
    );
  });

  it("writes series and long-term events", () => {
    expect(
      formatEventWhen({
        ...base,
        start: "2026-10-11",
        end: "2026-11-22",
        startTime: "18:00",
        endTime: "20:30",
        sessions: ["2026-10-11", "2026-10-18", "2026-10-25", "2026-11-01", "2026-11-08", "2026-11-15", "2026-11-22"],
      }).date,
    ).toBe("od neděle 11. 10. 2026, vždy 18:00–20:30");
    const ownTimes = ["2026-10-11", { date: "2026-10-18", startTime: "9:00" }];
    expect(
      formatEventWhen({ ...base, start: "2026-10-11", end: "2026-10-18", startTime: "18:00", sessions: ownTimes }).date,
    ).toBe("od neděle 11. 10. 2026");
    expect(
      formatEventWhen({ ...base, start: "2026-10-01", end: "2027-04-29", longTerm: { weeklyAt: "18:30" } }).date,
    ).toBe("1. 10. 2026 – 29. 4. 2027, každý čtvrtek od 18:30");
    expect(formatEventWhen({ ...base, start: "2026-03-01", end: "2026-11-30", longTerm: true }).date).toBe(
      "březen – listopad 2026",
    );
  });

  it("builds the date block", () => {
    expect(eventDateBlock({ ...base, start: "2026-10-02", end: "2026-10-04" })).toEqual({
      top: "2.–4.",
      bottom: "října",
    });
    expect(
      eventDateBlock({
        ...base,
        start: "2026-10-11",
        end: "2026-11-22",
        sessions: ["2026-10-11", "2026-10-18", "2026-10-25", "2026-11-01", "2026-11-08", "2026-11-15", "2026-11-22"],
      }),
    ).toEqual({
      top: "11.",
      bottom: "října",
    });
    expect(
      eventDateBlock({ ...base, start: "2026-10-01", end: "2027-04-29", longTerm: { weeklyAt: "18:30" } }),
    ).toEqual({ top: "čt", bottom: "18:30" });
    expect(eventDateBlock({ ...base, start: "2026-03-01", end: "2026-11-30", longTerm: true })).toEqual({
      top: "III–XI",
      bottom: "2026",
    });
  });

  it("names months and file types", () => {
    expect(formatMonthYear("2026-10-01")).toBe("Říjen 2026");
    expect(fileType("/uploads/aktuality/6ab538eec7721.Plakát.png")).toBe("PNG");
    expect(fileType("https://example.cz/soubory/pozvanka")).toBe("");
  });
});

describe("status texts", () => {
  it("writes the weekday a postponed event moved from", () => {
    expect(formatFromWeekdayDate("2026-10-17")).toBe("ze soboty 17. 10.");
    expect(formatFromWeekdayDate("2026-10-18")).toBe("z neděle 18. 10.");
    expect(formatFromWeekdayDate("2026-10-15")).toBe("ze čtvrtka 15. 10.");
  });

  it("puts v or ve before a weekday", () => {
    expect(["2026-12-19", "2026-12-23", "2026-12-24", "2027-01-03"].map(onWeekday)).toEqual([
      "v sobotu",
      "ve středu",
      "ve čtvrtek",
      "v neděli",
    ]);
  });

  it("puts ze before 2, 3, 4, 7 and 17 o'clock, z before the other hours", () => {
    const ze = Array.from({ length: 24 }, (_, hour) => `${hour}:30`)
      .filter((time) => fromClockTime(time).startsWith("ze "))
      .map((time) => Number(time.split(":")[0]));
    expect(ze).toEqual([2, 3, 4, 7, 17]);
    expect(["8:00", "7:00", "17:30", "6:30", "23:00"].map(fromClockTime)).toEqual([
      "z 8:00",
      "ze 7:00",
      "ze 17:30",
      "z 6:30",
      "z 23:00",
    ]);
  });

  it("puts v or ve before a time", () => {
    expect(["9:30", "14:00", "18:00", "20:30", "2:00", "11:00"].map(atClockTime)).toEqual([
      "v 9:30",
      "ve 14:00",
      "v 18:00",
      "ve 20:30",
      "ve 2:00",
      "v 11:00",
    ]);
  });

  it("lists short dates", () => {
    expect(formatShortDates(["2026-10-18"])).toBe("18. 10.");
    expect(formatShortDates(["2026-10-18", "2026-10-25", "2026-11-01"])).toBe("18. 10., 25. 10. a\u00a01. 11.");
  });
});

describe("formatCompactDate", () => {
  it("writes the archive date column", () => {
    expect(formatCompactDate("2026-08-03")).toBe("3. 8.");
    expect(formatCompactDate("2026-08-08", "2026-08-15")).toBe("8.–15. 8.");
    expect(formatCompactDate("2026-07-30", "2026-08-02")).toBe("30. 7. – 2. 8.");
  });
});

describe("relativeDayName", () => {
  it("names today and tomorrow only", () => {
    expect(relativeDayName(0)).toBe("Dnes");
    expect(relativeDayName(1)).toBe("Zítra");
    expect(relativeDayName(2)).toBeUndefined();
    expect(relativeDayName(-1)).toBeUndefined();
  });
});

describe("formatFileSize", () => {
  it("uses kB below a megabyte and a decimal comma", () => {
    expect(formatFileSize(340_123)).toBe("340 kB");
    expect(formatFileSize(120)).toBe("1 kB");
    expect(formatFileSize(1_234_567)).toBe("1,2 MB");
  });
});

describe("formatCzk", () => {
  it.each([
    [0, "0 Kč"],
    [500, "500 Kč"],
    [57800, "57 800 Kč"],
    [664679, "664 679 Kč"],
  ])("%i → %s", (amount, expected) => {
    expect(formatCzk(amount)).toBe(expected.replaceAll(" ", " "));
  });
});

describe("formatPercent", () => {
  it.each([
    [0.087, "8,7 %"],
    [0.0064, "0,6 %"],
    [0.0015, "0,2 %"],
    [1, "100,0 %"],
  ])("%f → %s", (ratio, expected) => {
    expect(formatPercent(ratio)).toBe(expected.replaceAll(" ", " "));
  });
});

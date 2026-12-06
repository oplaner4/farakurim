import { differenceInCalendarDays, eachDayOfInterval } from "date-fns";
import {
  PLACE_IDS,
  type Announcement,
  type PlaceId,
  type RegularService,
  type ScheduleException,
  type ServiceSheet,
  type ServiceEntry,
  type ServiceSheetRecord,
  type SheetDay,
  type SheetRow,
} from "@/content/types/services";
import type { ClockTime, IsoDate } from "@/content/types/shared";
import { plural } from "@/lib/shared/czech";
import { inPrague, pragueDate, pragueDateTime, pragueWeekday } from "@/lib/shared/prague";
import { revSuffix } from "@/lib/shared/revision";
import { UPLOADS_PATH } from "@/lib/shared/uploads";
import { servicesOnDate } from "./masses";
import { moveTo, serviceMoves } from "./moves";

// The weekly service sheets as structured content (design/DESIGN.md §14.5–14.7).

/** The folder of the sheet PDFs under UPLOADS_PATH. */
export const SHEETS_FOLDER = "porady_bohosluzeb/";

/** The sheet's uploaded PDF: "porady_bohosluzeb/2026-10-04-porad-bohosluzeb.pdf", "…-r2.pdf" for a corrected one. */
export const sheetPdfFile = ({ validFrom, rev }: Pick<ServiceSheet, "validFrom" | "rev">) =>
  `${SHEETS_FOLDER}${validFrom}-porad-bohosluzeb${revSuffix(rev)}.pdf`;

/** The full sheet of a stored record: the URL of its PDF. */
export const toSheet = (record: ServiceSheetRecord): ServiceSheet => ({
  ...record,
  pdfUrl: `${UPLOADS_PATH}${sheetPdfFile(record)}`,
});

const isPlaceId = (place: string, places: readonly PlaceId[]): place is PlaceId =>
  (places as readonly string[]).includes(place);

/** Every date from `validFrom` to `validTo`, in order (Prague days, so the DST change counts one day). */
export const periodDates = (validFrom: IsoDate, validTo: IsoDate): IsoDate[] =>
  eachDayOfInterval(
    { start: pragueDateTime(validFrom, "12:00"), end: pragueDateTime(validTo, "12:00") },
    { in: inPrague },
  ).map((day) => pragueDate(day));

/**
 * Schedule exceptions from the service sheet: every day of the sheet's week gets exactly the masses and mass-like
 * services its rows list at the parish churches, never the regular schedule, so a change or a cancellation is entered
 * only once. Days after the week fall back to the regular schedule.
 */
export function sheetExceptions(
  sheet: Pick<ServiceSheet, "days" | "validFrom" | "validTo">,
  places: readonly PlaceId[],
): ScheduleException[] {
  return periodDates(sheet.validFrom, sheet.validTo).map((date) => {
    const rows = sheet.days.find((d) => d.date === date)?.rows ?? [];
    return { date, reason: "dle ohlášek", services: rowServices(rows, places) };
  });
}

/** The masses and mass-like services that `rows` list at the parish churches `places`. */
function rowServices(rows: SheetRow[], places: readonly PlaceId[]): ServiceEntry[] {
  return rows.flatMap((r) => {
    if (!isPlaceId(r.place, places)) return [];
    if (r.mass) return [{ time: r.time, place: r.place }];
    if (r.service) return [{ time: r.time, place: r.place, title: r.title }];
    return [];
  });
}

/**
 * All schedule exceptions by date: every day of every sheet (`sheetExceptions()`), the newer sheet replacing a day it
 * shares with the older one, and the hand-entered `later` ones on the days no sheet covers (after the last sheet or in
 * a gap between two). A hand-entered exception a sheet covers is dropped, so the sheets always win over it. `sheets`
 * are sorted by `validFrom`.
 */
export function scheduleExceptions(
  sheets: Pick<ServiceSheet, "days" | "validFrom" | "validTo">[],
  later: ScheduleException[],
  places: readonly PlaceId[],
): ScheduleException[] {
  const byDate = new Map<IsoDate, ScheduleException>();
  for (const sheet of sheets) for (const x of sheetExceptions(sheet, places)) byDate.set(x.date, x);
  const uncovered = later.filter((x) => !byDate.has(x.date));
  return [...byDate.values(), ...uncovered].sort((a, b) => (a.date < b.date ? -1 : 1));
}

/** The sheet whose period (`validFrom` to `validTo`) holds `date`, if any. */
export const sheetCovering = <T extends Pick<ServiceSheet, "validFrom" | "validTo">>(sheets: T[], date: IsoDate) =>
  sheets.find((s) => s.validFrom <= date && date <= s.validTo);

/**
 * The sheet shown on `today`: the last one (sorted by `validFrom`) whose week has started, so the newer sheet wins
 * the Sunday two sheets share and a stale sheet stays until the next one arrives; the first one before any started.
 */
export function currentSheet<T extends { validFrom: IsoDate }>(sheets: T[], today: IsoDate): T | undefined {
  return sheets.findLast((s) => s.validFrom <= today) ?? sheets[0];
}

/** "2026-10-04 – 2026-10-11" for the messages. */
export const period = (s: Pick<ServiceSheet, "validFrom" | "validTo">) => `${s.validFrom} – ${s.validTo}`;

/**
 * How `sheets` break their order: each must start on or after the previous one's `validTo`, so two consecutive
 * sheets share at most that day. One message per offending sheet; empty when they are in order.
 */
export function sheetOrderProblems(sheets: Pick<ServiceSheet, "validFrom" | "validTo">[]): string[] {
  return sheets.flatMap((s, i) =>
    i > 0 && s.validFrom < sheets[i - 1].validTo
      ? [`${period(s)} starts before ${period(sheets[i - 1])} ends (only its last day may be shared)`]
      : [],
  );
}

/**
 * Whether a mass at `time` in `place` on `date` is a "změna": the weekday has a regular mass, and none of that date
 * (`rule` and `closed` break applied) is at that time and place. A weekday without any regular mass has nothing to
 * change.
 */
export function isChangedMass(date: IsoDate, time: ClockTime, place: PlaceId, regular: RegularService[]): boolean {
  if (!regular.some((s) => !s.title && s.weekday === pragueWeekday(date))) return false;
  return !servicesOnDate(date, { regular, exceptions: [] }).some(
    (s) => !s.title && s.time === time && s.place === place,
  );
}

/**
 * Tags a mass "změna" (`changed`) when its time and place are not a regular mass of that date (`isChangedMass`).
 * The masses outside the parish ("Tišnov") stay untagged; a `changed: true` entered by hand (the PDF marks a change)
 * is kept.
 */
export function markChanges(days: SheetDay[], regular: RegularService[]): SheetDay[] {
  return days.map((day) => ({
    ...day,
    rows: day.rows.map((row) =>
      row.mass &&
      !row.changed &&
      isPlaceId(row.place, PLACE_IDS) &&
      isChangedMass(day.date, row.time, row.place, regular)
        ? { ...row, changed: true }
        : row,
    ),
  }));
}

/** A sheet row as the weekly schedule shows it: a moved mass also names the regular time it comes from. */
export type ShownRow = SheetRow & { movedFrom?: ClockTime };

export type ShownDay = Omit<SheetDay, "rows"> & { rows: ShownRow[] };

/**
 * Gives a mass clearly moved to another time of its day and church (`serviceMoves`, as the Bohoslužby calendar moves
 * it) the regular time it comes from, `movedFrom`.
 */
export function markMoves(days: SheetDay[], regular: RegularService[]): ShownDay[] {
  return days.map((day) => {
    const regularDay = servicesOnDate(day.date, { regular, exceptions: [] });
    const moves = serviceMoves(regularDay, rowServices(day.rows, PLACE_IDS));
    return {
      ...day,
      rows: day.rows.map((row) => {
        const move = row.mass && isPlaceId(row.place, PLACE_IDS) && moveTo(moves, { time: row.time, place: row.place });
        return move ? { ...row, movedFrom: move.movedFrom } : row;
      }),
    };
  });
}

/** Changes first, the rest in the editor's order (§14.5). */
export const sortAnnouncements = (items: Announcement[]): Announcement[] =>
  [...items].sort((a, b) => Number(b.category === "change") - Number(a.category === "change"));

export type WeekView<T extends Pick<SheetDay, "date"> = SheetDay> = {
  days: T[];
  /** Days before today that the toggle can show; 0 hides the toggle. */
  pastCount: number;
};

/**
 * Today and the coming days, or the whole week when `showPast` is set. Once the whole week is over, all
 * days show and there is nothing to toggle.
 */
export function weekView<T extends Pick<SheetDay, "date">>(days: T[], today: IsoDate, showPast: boolean): WeekView<T> {
  const upcoming = days.filter((d) => d.date >= today);
  if (upcoming.length === 0) return { days, pastCount: 0 };
  const pastCount = days.length - upcoming.length;
  return { days: showPast ? days : upcoming, pastCount };
}

/**
 * Whether the service sheet covers one week (up to 8 days, Sunday to Sunday): the labels then say "týden". A longer
 * sheet (two weeks around holidays) is labelled by its dates only.
 */
export const isOneWeek = (sheet: Pick<ServiceSheet, "validFrom" | "validTo">): boolean => periodLength(sheet) < 8;

/** The days from `validFrom` to `validTo` (Prague days): 7 for Sunday to Sunday. */
export const periodLength = ({ validFrom, validTo }: Pick<ServiceSheet, "validFrom" | "validTo">): number =>
  differenceInCalendarDays(pragueDateTime(validTo, "12:00"), pragueDateTime(validFrom, "12:00"), { in: inPrague });

/** "Zobrazit celý týden (+3 dny)", or "Zobrazit celé období (+9 dní)" for a sheet longer than a week. */
export const showWeekLabel = (pastCount: number, oneWeek = true) =>
  `Zobrazit ${oneWeek ? "celý týden" : "celé období"} (+${pastCount} ${plural(pastCount, ["den", "dny", "dní"])})`;

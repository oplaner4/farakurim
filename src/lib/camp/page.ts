import { differenceInCalendarDays } from "date-fns";
import type { CampPage, CampRegistration } from "@/content/types/camp";
import type { IsoDate } from "@/content/types/shared";
import { formatNumericDate, formatShortDate, formatWeekdayDate, plural } from "@/lib/shared/czech";
import { inPrague, pragueDate, pragueDateTime } from "@/lib/shared/prague";
import { campDates } from "./years";

// The page of the year's camp (design/DESIGN.md §29.7): its address, dates and the state of the registration.

export const campPageHref = (year: number) => `/farni_tabor/${year}/`;

/** "Tábor 2027" */
export const campPageTitle = (year: number) => `Tábor ${year}` as const;

/** `soon` before it opens, `last` with the last few places, `full` with a waiting list, `closed` after the deadline. */
export type RegistrationState = "soon" | "open" | "last" | "full" | "closed";

/** Fewer free places than this are "Poslední volná místa". */
export const LAST_PLACES = 5;

/** The state at the instant `now`. Without a form there is nothing to fill in yet, so it stays `soon`. */
export function registrationState(registration: CampRegistration, now: number): RegistrationState {
  const { opens, opensAt = "0:00", closes, form, freePlaces } = registration;
  if (pragueDate(now) > closes) return "closed";
  if (!form || now < pragueDateTime(opens, opensAt).getTime()) return "soon";
  if (freePlaces === 0) return "full";
  return freePlaces !== undefined && freePlaces < LAST_PLACES ? "last" : "open";
}

/** While it is open (also for the last places), the homepage pins the camp first in Aktuality. */
export const isRegistrationOpen = (state: RegistrationState) => state === "open" || state === "last";

/** "Přihlášky" in the next camp's panel on O táboru (§29.2). */
export function registrationSummary({ opens, closes }: CampRegistration, state: RegistrationState): string {
  return {
    soon: `od ${formatNumericDate(opens)}`,
    open: `otevřeny do ${formatNumericDate(closes)}`,
    last: "poslední volná místa",
    full: "obsazeno, přijímáme náhradníky",
    closed: "ukončeny",
  }[state];
}

/** How full the camp is, in whole percent: 70 for 12 free places of 40. */
export const occupancy = (freePlaces: number, capacity: number) => Math.round((1 - freePlaces / capacity) * 100);

/** "ne 4. 7. 2027" */
export const campDay = (date: IsoDate) => `${formatWeekdayDate(date).toLowerCase()} ${date.slice(0, 4)}`;

/** "ne 4. 7. – so 10. 7. 2027" */
export const campSpan = (start: IsoDate, end: IsoDate) => `${formatWeekdayDate(start).toLowerCase()} – ${campDay(end)}`;

/** "7 dní, 6 nocí" */
export function campLength(start: IsoDate, end: IsoDate): string {
  const nights = differenceInCalendarDays(pragueDateTime(end, "12:00"), pragueDateTime(start, "12:00"), {
    in: inPrague,
  });
  const days = nights + 1;
  return `${days} ${plural(days, ["den", "dny", "dní"])}, ${nights} ${plural(nights, ["noc", "noci", "nocí"])}`;
}

/** The page's lead: "Piráti · 4.–10. 7. 2027 · Staré Hutě", the theme once it is known. */
export const campLead = ({ theme, start, end, place }: Pick<CampPage, "theme" | "start" | "end" | "place">) =>
  [theme, campDates(start, end), place.name].filter(Boolean).join(" · ");

/** What the homepage's pinned card needs (§29.7, "Elsewhere while the page exists"). */
export type PinnedCamp = Pick<CampPage, "year" | "href" | "photo" | "registration"> & { text: string };

export const pinnedCamp = (page: CampPage): PinnedCamp => ({
  year: page.year,
  href: page.href,
  photo: page.photo,
  registration: page.registration,
  text: `${campDates(page.start, page.end)} · ${page.place.name}. Přihlášky do ${formatShortDate(page.registration.closes)}`,
});

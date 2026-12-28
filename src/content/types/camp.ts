import type { ContactPerson } from "./activities";
import type { AlbumPhoto } from "./gallery";
import type { ClockTime, IsoDate } from "./shared";
import type { Position } from "./venues";

// Tábor (camp.ts, design/DESIGN.md §29): O táboru, Vedoucí, Kontakt and Ročníky.

/** The next camp's panel on O táboru (§29.2): "Tábor 2027 – připravujeme" until its page exists. */
export type NextCamp = {
  year: number;
  /** Set once the dates are known; until then the panel says "upřesníme". */
  start?: IsoDate;
  end?: IsoDate;
  /** "zveřejníme zde a v aktualitách" until the applications open. */
  applications: string;
  /** The year's own page, once its content exists (`CampPage`): the panel's main button becomes "Více o táboru <year>". */
  href?: string;
};

/** The registration of the year's camp (§29.7, 2); its state follows from the dates and the count. */
export type CampRegistration = {
  opens: IsoDate;
  /** The time it opens at; the start of the day when left out. */
  opensAt?: ClockTime;
  /** The last day of the registration. */
  closes: IsoDate;
  /** The online form (Google Forms). Until it is filled in, the panel says the registration opens soon. */
  form?: string;
  /** A form of its own for the waiting list; `form` when left out. */
  waitingListForm?: string;
  /**
   * Left out when the page is first published (no meter); filled in by hand when places stay free, or as 0 once the
   * camp is full ("Obsazeno", with the waiting list).
   */
  freePlaces?: number;
};

/** The wide photo or poster of a Tábor page; `focusY` (percent) keeps its subject in the box. */
export type CampPhoto = { src: string; small: string; alt: string; focusY?: number };

/**
 * The page of the year's camp (§29.7), "Tábor 2027". It exists only once its content does. It has no theme: the camp
 * game's theme is a secret until the camp, and only a past year (`CampYear`) names it.
 */
export type CampPage = {
  year: number;
  href: string;
  start: IsoDate;
  end: IsoDate;
  /** A photo or the camp's poster; a designed placeholder without it. */
  photo?: CampPhoto;
  /** "tábořiště Údolí, Obec", with its pin on the map. */
  place: { name: string; position?: Position };
  /** Whole Kč. */
  price: number;
  /** What the price includes. */
  priceIncludes: string;
  /** How many children the camp takes. */
  capacity: number;
  /** "společně autobusem", "odjezd od fary v Kuřimi" */
  transport: { summary: string; note: string };
  /** The leaders confirm a registration within this many days. */
  confirmationDays: number;
  registration: CampRegistration;
  payment: { account: string; due: IsoDate };
  /** The files to download, with what to do with each: "potvrdí lékař, platí 2 roky". */
  documents: { title: string; note: string; file: string }[];
  /** "Setkání všech účastníků" before the camp. */
  meeting: { date: IsoDate; time: ClockTime; note: string };
  /** On the first day. */
  departure: { time: ClockTime; note: string };
  /** On the last day. */
  arrival: { time: ClockTime; note: string };
  packing: {
    /** A sentence about phones and electronics. */
    electronics: string;
    groups: { title: string; items: string[] }[];
    /** The list to print (PDF). */
    list?: string;
  };
  faq: { question: string; answer: string }[];
};

/** "Co pro nás tábor znamená": a participant's own words (§29.2, 6). */
export type CampQuote = { name: string; text: string };

/** A team member's badge; the role also puts the card in its group (§29.3). */
export type CampRole = "Hlavní vedoucí" | "Zdravotnice" | "Zdravotník" | "Vedoucí" | "Praktikant" | "Praktikantka";

/**
 * One member of the team (§29.3). Many are minors: first name only, the age and photo optional, a photo published
 * only with consent (the parents' for under-18s). The photo is 4:5, uploaded to tabor/vedouci/.
 */
export type CampTeamMember = {
  /** First name only: "Honza", "Kuba D." */
  name: string;
  age?: number;
  role: CampRole;
  /** One or two sentences. */
  bio: string;
  photo?: AlbumPhoto;
};

/** The team of one year, in page order (the order within each group). */
export type CampTeam = { year: number; members: CampTeamMember[] };

/** A past camp on Ročníky (§29.5). */
export type CampYear = {
  year: number;
  /** The camp game's theme ("Piráti z Ostrova"), when known. */
  theme?: string;
  start: IsoDate;
  end: IsoDate;
  /** "fara v Ostrově u Macochy" */
  place: string;
  /** The year's album on Zonerama, once published. */
  album?: string;
  /** A landscape photo of the year, uploaded to tabor/rocniky/<year>.webp, shown on the year's tint. */
  cover?: string;
};

/** Kontakt (§29.4): the only people to ask, and the note about reaching them during the camp. */
export type CampContacts = {
  people: ContactPerson[];
  duringCamp: string;
};

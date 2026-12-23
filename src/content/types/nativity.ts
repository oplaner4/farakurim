import type { AlbumPhoto } from "./gallery";
import type { ClockTime, IsoDate, YoutubeVideo } from "./shared";
import type { VenueId } from "./venues";

// Betlémy (design/DESIGN.md §30): one record per season. The exhibition's opening days decide what the page shows
// (before, during or after the exhibition) and when the seasonal main-menu item says "Betlémy" (§4.1a).

/** One day the exhibition is open, with an optional note ("zahájení výstavy", "poslední den"). */
export type NativityOpeningDay = { date: IsoDate; from: ClockTime; to: ClockTime; note?: string };

/**
 * A day with times reserved for the classes of schools and nurseries ("Pro školy a školky", under the opening hours).
 * The classes have their slots assigned already, so the page names only the times, never which school comes when.
 */
export type NativitySchoolVisit = {
  date: IsoDate;
  schools?: { from: ClockTime; to: ClockTime };
  nurseries?: { from: ClockTime; to: ClockTime };
};

/** A place of the exhibition ("Kde výstavu najdete"): a card in its tint with the parts of the place. */
export type NativityPlace = {
  name: string;
  /** The line under the name: the town or the street. */
  address: string;
  notes: string[];
  color: "blue" | "green";
  /** "Bezbariérový vstup" */
  accessible?: boolean;
};

/** A photo of the season's exhibition, uploaded to betlemy/<year>/, with its alt text. */
export type NativityPhoto = AlbumPhoto & { alt: string };

/** "Novinka roku": the year's featured nativity scene, the first panel of "Co uvidíte". */
export type NativityNovelty = {
  title: string;
  text: string;
  /** Where the visitors find it, after the text: "Najdete ho na farním dvorku." */
  where?: string;
  photo?: NativityPhoto;
  author: {
    /** As in the thanks: "br. Milan Doleček". */
    name: string;
    /** "z Vranova u Brna" */
    place: string;
    /** "O autorovi" */
    bio: string;
  };
};

/**
 * One card of "Betlemáři, kteří nám zapůjčili betlémy", in the order entered. Exhibitors without a text yet are left
 * out; photos of people only with their consent.
 */
export type NativityExhibitor = {
  name: string;
  /** After the name, with its preposition: "z Prahy". Left out when the name says it ("Kuřimské ženy z paličkování"). */
  place?: string;
  /** The pill under the photo: the technique or the kind of nativity scene, "soustružené figurky". */
  tag: string;
  /** Two or three lines in the third person. */
  teaser: string;
  /** "Celý medailonek": the exhibitor's own words, lightly edited, one string per paragraph. */
  text?: string[];
  /** A photo of their nativity scene, 4:3. */
  photo?: AlbumPhoto;
};

/** An Instagram reel of "Betlémy ve videu", played in the video lightbox only after a click. */
export type NativityVideo = {
  title: string;
  /** The clean reel URL of a public account, without tracking parameters: https://www.instagram.com/reel/<id>/. */
  url: string;
  /** Our own still, 9:16; a designed placeholder until there is one. */
  poster?: string;
};

/** One nativity scene of "Soutěž o nej betlém", by the number visitors write on their ballot. */
export type NativityContestCandidate = {
  /** "č. 1": the same number as on the ballot and at the exhibition. */
  number: number;
  /** "3.A", "3. třídy – společná práce" */
  className: string;
  school: string;
  /** The nativity scene, uploaded to betlemy/<year>/; a designed placeholder until there is one. */
  photo?: AlbumPhoto;
};

/** One of the three places on the podium, 1st to 3rd: the candidate's number and its votes. */
export type NativityContestResult = { number: number; votes: number };

export type NativityContest = {
  /** Who made them, after "které vyrobily": "třetí třídy". */
  entrants: string;
  /** Where their schools are, after "základních škol": "z Kuřimi a Moravských Knínic". */
  from: string;
  /** "Soutěžní betlémy", by number. */
  candidates: NativityContestCandidate[];
  /** After the exhibition: one line on the voting, then the podium, 1st to 3rd. */
  summary?: string;
  results?: NativityContestResult[];
};

/** "Společný kuřimský betlém": the figures visitors bring. */
export type NativitySharedScene = {
  /** The year it began. */
  since: number;
  maxHeight: string;
  from: IsoDate;
  to: IsoDate;
  where: string;
  /** "Dotazy" */
  phone: string;
};

/** "Betlémské putování Kuřimí" */
export type NativityWalk = {
  /** The number of nativity scenes on the way. */
  stops: number;
  /** After the number: "předposlední zastávkou je venkovní betlém ZŠ DiviZna". */
  note?: string;
  /** "Termín a začátek trasy"; "upřesníme" until set. */
  schedule?: string;
};

/** "Místo pro modlitbu": the mass for the intentions written at the exhibition. */
export type NativityIntentionsMass = { date: IsoDate; time: ClockTime };

/** "Místo pro modlitbu" before and during the exhibition: the place's photo (16:9) and the line written there. */
export type NativityPrayerPlace = { photo: NativityPhoto; quote?: string };

export type NativitySeason = {
  year: number;
  /** "7. ročník" */
  edition: number;
  /** In date order; the first and the last day bound the exhibition. */
  openingDays: NativityOpeningDay[];
  /** The line under the opening hours. */
  hoursNote?: string;
  /** In date order; not opening days, so they never change the page's state. Left out when not published. */
  schoolVisits?: NativitySchoolVisit[];
  places: NativityPlace[];
  /** "Orientační plánek (PDF)" */
  planUrl: string;
  /** The plan as an image: the plan buttons open it in the lightbox, with `planUrl` to download. */
  planImage?: string;
  /** The venue "Navigovat" leads to. */
  venue: VenueId;
  novelty?: NativityNovelty;
  /** "Betlemáři, kteří nám zapůjčili betlémy"; also named in "Děkujeme vystavovatelům" after the exhibition. */
  exhibitors?: NativityExhibitor[];
  /** What the exhibitors brought, in bold in the lead line: "kolem 150 betlémů". */
  exhibitorsTotal?: string;
  /** The small cards at the end of "Co uvidíte"; `count` starts the text in bold ("Kolem 30 betlémů"). */
  highlights: { title: string; text: string; count?: string }[];
  /** The TV report on the exhibition, above the reels of "Betlémy ve videu". */
  report?: YoutubeVideo;
  /** The reels of "Betlémy ve videu"; the block is left out without a report and reels. */
  videos?: NativityVideo[];
  /** "Soutěž o nej betlém"; the block is left out until the contest is known. */
  contest?: NativityContest;
  sharedScene: NativitySharedScene;
  /** "Betlémské putování Kuřimí"; the block is left out until the walk is known. */
  walk?: NativityWalk;
  /** The mass for the intentions written at the exhibition; its date "upřesníme" until it is known. */
  intentionsMass?: NativityIntentionsMass;
  /** The candles and the box for intentions; without it "Místo pro modlitbu" shows a candle icon. */
  prayerPlace?: NativityPrayerPlace;
  /** The status panel's photo, uploaded to betlemy/<year>/; a designed placeholder until there is one. */
  photo?: NativityPhoto;
  /** Photos from the season's album, shown after the exhibition (6, the first ones in the grid, all in the lightbox). */
  photos?: AlbumPhoto[];
};

/** A past year's exhibition album on Zonerama. */
export type NativityAlbum = { year: number; url: string };

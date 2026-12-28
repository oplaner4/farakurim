import { describe, expect, it } from "vitest";
import samplePage from "@/content/camp-page.sample.json";
import camp from "@/content/camp.json";
import { problemPaths } from "@/test/content-checks";
import { campFileSchema, type StoredCamp } from "./schema";

// The rules are tested on a small sample, so a change of the real content never breaks them (.claude/rules/tests.md).
const sample: StoredCamp = {
  hero: { src: "/uploads/tabor/uvod.webp", small: "/uploads/tabor/uvod-nahled.webp", alt: "Tábor" },
  next: { year: 2027, applications: "zveřejníme zde" },
  quotes: [{ name: "Jakub", text: "Tábor je společenství." }],
  team: {
    year: 2026,
    members: [
      { name: "Honza", role: "Hlavní vedoucí", bio: "Jezdí od dětství.", photo: "honza" },
      { name: "Bára", role: "Zdravotnice", bio: "Stará se o zdraví." },
    ],
  },
  contacts: {
    people: [{ name: "Jan Novák", role: "hlavní vedoucí", phone: "123 456 789", email: "jan@example.cz" }],
    duringCamp: "Volejte večer.",
  },
  years: [
    { year: 2026, start: "2026-08-08", end: "2026-08-15", place: "fara" },
    { year: 2025, start: "2025-08-09", end: "2025-08-16", place: "chata" },
    { year: 2024, start: "2024-08-10", end: "2024-08-17", place: "základna" },
  ],
};
const copy = () => structuredClone(sample);
const paths = (file: unknown) => problemPaths(campFileSchema.safeParse(file));

describe("campFileSchema", () => {
  it("accepts the camp's file", () => {
    expect(paths(camp)).toEqual([]);
    expect(paths(sample)).toEqual([]);
  });

  it("refuses an unknown key and a blank bio", () => {
    const file = copy();
    file.team.members[0].bio = " ";
    expect(paths({ ...file, x: 1 })).toEqual(["team.members.0.bio", ""]);
  });

  describe("the year's page", () => {
    const withPage = (): StoredCamp => ({ ...copy(), next: structuredClone(samplePage) });

    it("accepts the sample the preview shows", () => {
      expect(paths(withPage())).toEqual([]);
    });

    it("refuses a page without the camp's dates, or a registration or meeting after the camp starts", () => {
      const undated = withPage();
      delete undated.next.start;
      delete undated.next.end;
      expect(paths(undated)).toEqual(["next.page"]);
      const late = withPage();
      late.next.page!.meeting.date = late.next.start!;
      expect(paths(late)).toEqual(["next.page"]);
    });

    it("refuses a form that is not https, a wrong account and more free places than the capacity", () => {
      const file = withPage();
      const page = file.next.page!;
      page.registration.form = "http://forms.gle/x";
      page.registration.freePlaces = page.capacity + 1;
      page.payment.account = "123";
      expect(paths(file).sort()).toEqual([
        "next.page.payment.account",
        "next.page.registration.form",
        "next.page.registration.freePlaces",
      ]);
    });

    it("refuses the camp's theme, a secret until the camp", () => {
      const file = withPage();
      expect(paths({ ...file, next: { ...file.next, page: { ...file.next.page, theme: "Piráti" } } })).toEqual([
        "next.page",
      ]);
    });

    it("refuses a registration that closes before it opens", () => {
      const file = withPage();
      const { registration } = file.next.page!;
      registration.opens = "2027-05-01";
      registration.closes = "2027-04-01";
      expect(paths(file)).toEqual(["next.page.registration.closes"]);
    });
  });

  it("refuses years out of newest-first order, and a year listed twice", () => {
    const file = copy();
    [file.years[0], file.years[1]] = [file.years[1], file.years[0]];
    expect(paths(file)).toEqual(["years.1"]);
    const twice = copy();
    twice.years.splice(1, 0, twice.years[0]);
    expect(paths(twice)).toEqual(["years.1"]);
  });

  it("refuses a year that ends before it starts, or starts in another year", () => {
    const file = copy();
    file.years[1].end = "2025-01-01";
    file.years[2].start = "2023-08-01";
    expect(paths(file)).toEqual(["years.1", "years.2"]);
  });

  it("refuses an album outside the parish's Zonerama profile, and a cover marker that is not true", () => {
    const file = copy();
    file.years[1].album = "https://www.zonerama.com/Other/Album/1";
    file.years[2].cover = false as never;
    expect(paths(file)).toEqual(["years.1.album", "years.2.cover"]);
  });

  it("refuses a role outside the camp's six", () => {
    const file = copy();
    file.team.members[0].role = "Kuchař" as never;
    expect(paths(file)).toEqual(["team.members.0.role"]);
  });

  it("refuses a member listed twice and a member's surname", () => {
    const file = copy();
    file.team.members[1].name = "Bára Nováková";
    file.team.members.push(file.team.members[0]);
    expect(paths(file)).toEqual(["team.members.1.name", `team.members.${file.team.members.length - 1}`]);
  });

  it("refuses a next camp that is not after the last year listed, or with only one of its dates", () => {
    const file = copy();
    file.next.year = file.years[0].year;
    expect(paths(file)).toEqual(["next.year"]);
    const half = copy();
    half.next = { ...half.next, start: `${half.next.year}-08-01` } as never;
    expect(paths(half)).toEqual(["next"]);
  });

  it("refuses a quote of someone already quoted, and a contact without a phone or an e-mail", () => {
    const file = copy();
    file.quotes.push(file.quotes[0]);
    delete (file.contacts.people[0] as { phone?: string }).phone;
    expect(paths(file)).toEqual([`quotes.${file.quotes.length - 1}`, "contacts.people.0.phone"]);
  });

  it("refuses a hero photo outside the uploads", () => {
    const file = copy();
    file.hero.src = "https://example.com/tabor.webp";
    expect(paths(file)).toEqual(["hero.src"]);
  });
});

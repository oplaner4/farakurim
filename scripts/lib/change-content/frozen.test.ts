import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { contacts } from "@/content/loaders/parish";
import { ROOT } from "../content-files";
import { VENUE_LIST, venueRecord } from "../test-helpers/venues";
import { frozenProblem, frozenSteps } from "./frozen";

/** The parts of the two files the tests change. */
type Data = {
  profileUrl: string;
  texts: { lead: string };
  issues: { note?: string }[];
  albums: { id: string; title: string; date: string; href: string; photoCount: number }[];
};

const read = (file: string) => JSON.parse(readFileSync(join(ROOT, "src/content", file), "utf8")) as Data;
/** A changed deep copy of the real file. */
const changed = (file: string, change: (data: Data) => void) => {
  const data = read(file);
  change(data);
  return data;
};

describe("frozenProblem of petrklic.json", () => {
  const before = read("petrklic.json");
  const problem = (change: (data: Data) => void) =>
    frozenProblem("petrklic.json", before, changed("petrklic.json", change));

  it("passes the same file and a changed text", () => {
    expect(problem(() => {})).toBeUndefined();
    expect(problem((data) => (data.texts.lead = "Nový úvod."))).toBeUndefined();
  });

  it("refuses a changed note, a removed issue", () => {
    const refusal = "it changes the Petrklíč issues, which a content change may not (parish-correct-petrklic)";
    expect(problem((data) => (data.issues[0].note = "Jiná poznámka"))).toBe(refusal);
    expect(problem((data) => data.issues.pop())).toBe(refusal);
  });
});

describe("frozenProblem of gallery.json", () => {
  const before = read("gallery.json");
  const problem = (change: (data: Data) => void) =>
    frozenProblem("gallery.json", before, changed("gallery.json", change));
  const refusal = "it changes the gallery beyond the albums' titles";

  it("passes a changed album title", () => {
    expect(problem((data) => (data.albums[0].title = "Jiný název"))).toBeUndefined();
  });

  it("refuses a changed date, href, photoCount, profileUrl or an added album", () => {
    expect(problem((data) => (data.albums[0].date = "2000-01-01"))).toBe(refusal);
    expect(problem((data) => (data.albums[0].href += "1"))).toBe(refusal);
    expect(problem((data) => (data.albums[0].photoCount += 1))).toBe(refusal);
    expect(problem((data) => (data.profileUrl += "1"))).toBe(refusal);
    expect(problem((data) => data.albums.push({ ...data.albums[0], id: "novy" }))).toBe(refusal);
  });
});

describe("frozenProblem of venues.json", () => {
  const before = { venues: VENUE_LIST };
  const [kostel, fara, kaple] = VENUE_LIST;

  it("passes a venue added or renamed", () => {
    const sal = venueRecord("kurim-sal", "Sál", "Kuřim");
    expect(frozenProblem("venues.json", before, { venues: [...VENUE_LIST, sal] })).toBeUndefined();
    expect(
      frozenProblem("venues.json", before, { venues: [{ ...kostel, name: "Kostel" }, fara, kaple] }),
    ).toBeUndefined();
  });

  it("refuses a removed venue, the parish office's address and a list that breaks its rules", () => {
    expect(frozenProblem("venues.json", before, { venues: [kostel, fara] })).toBe("it removes the venue ceska-kaple");
    const office = { ...fara, address: { ...fara.address, streetAddress: "Jiná 1" } };
    expect(frozenProblem("venues.json", before, { venues: [kostel, office, kaple] })).toBe(
      `it changes the address of ${contacts.venue}, the parish office`,
    );
    expect(frozenProblem("venues.json", before, { venues: [{ id: "x" }] })).toBe("the venue list breaks its rules");
  });
});

describe("frozenSteps", () => {
  it.each([
    ["it changes the Petrklíč issues, which a content change may not (parish-correct-petrklic)", "`issues`"],
    ["it changes the gallery beyond the albums' titles", "parish-create-album"],
    ["it changes the carousel beyond the photos' descriptions", "`alt`"],
    ["it changes the parish office's address, which the venue list holds too", "both files"],
  ])("says what to do when %s", (problem, step) => {
    expect(frozenSteps(problem)).toEqual([expect.stringContaining(step)]);
  });

  it("has none for a problem without a step", () => {
    expect(frozenSteps("the venue list breaks its rules")).toEqual([]);
  });
});

it("never refuses another file", () => {
  expect(frozenProblem("groups.json", { a: 1 }, { a: 2 })).toBeUndefined();
});

describe("frozenProblem of parish.json", () => {
  type Parish = {
    contacts: Record<string, string>;
    priest: { name: string };
    carouselSlides: { file: string; alt: string }[];
  };
  const before = JSON.parse(readFileSync(join(ROOT, "src/content/parish.json"), "utf8")) as Parish;
  const problem = (change: (data: Parish) => void) => {
    const after = structuredClone(before);
    change(after);
    return frozenProblem("parish.json", before, after);
  };

  it("passes a changed phone, priest and photo description", () => {
    expect(problem((data) => (data.contacts.phone = "700 000 000"))).toBeUndefined();
    expect(problem((data) => (data.priest.name = "Jan Novák"))).toBeUndefined();
    expect(problem((data) => (data.carouselSlides[0].alt = "Jiný popis"))).toBeUndefined();
  });

  it("refuses a carousel photo added, removed, renamed or moved", () => {
    const refusal = "it changes the carousel beyond the photos' descriptions";
    expect(problem((data) => data.carouselSlides.push({ file: "8.webp", alt: "Kostel" }))).toBe(refusal);
    expect(problem((data) => data.carouselSlides.pop())).toBe(refusal);
    expect(problem((data) => (data.carouselSlides[0].file = "8.webp"))).toBe(refusal);
    expect(problem((data) => data.carouselSlides.reverse())).toBe(refusal);
  });

  it.each(["street", "postalCode", "town", "venue", "mapEmbed"])("refuses a changed %s of the office", (field) => {
    expect(problem((data) => (data.contacts[field] = "x"))).toBe(
      "it changes the parish office's address, which the venue list holds too",
    );
  });
});

describe("frozenProblem of masses.json", () => {
  it("passes any change", () => {
    expect(frozenProblem("masses.json", { regularServices: [1] }, { regularServices: [] })).toBeUndefined();
  });
});

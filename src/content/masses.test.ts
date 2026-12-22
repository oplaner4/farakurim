import { describe, expect, it } from "vitest";
import { regularServices } from "@/content/loaders/masses";
import { parishChurches, places } from "./masses";
import { venues } from "@/content/loaders/venues";
import { positionMapHref, venueMapHref } from "@/lib/shared/links";
import { venueLocation } from "@/lib/shared/venues";
import { parish } from "@/content/loaders/parish";

describe("Pravidelné bohoslužby (masses.ts, masses.json)", () => {
  // The schedule's own rules are the schema's (massesFileSchema in src/lib/services/schema.ts).
  it("has no regular service in a place with services by agreement", () => {
    expect(regularServices.filter((s) => places[s.place].byAgreement)).toEqual([]);
  });

  it("gives every place a locative and a venue with the calendar's location", () => {
    for (const [id, p] of Object.entries(places)) expect(p.locative, id).toMatch(/^ve? \S/);
    // The Bohoslužby calendar matches its events by this location: a change rewrites every upcoming service.
    expect(Object.fromEntries(Object.entries(places).map(([id, p]) => [id, venueLocation(venues[p.venue])]))).toEqual({
      kurim: "Kostel sv. Maří Magdalény, Pátera Peši, 664 34 Kuřim, Česko",
      "moravske-kninice": "Kostel sv. Markéty, Kuřimská, 664 34 Moravské Knínice, Česko",
      jinacovice: "Kaple sv. Máří Magdaleny, Jinačovice 46, 664 34 Jinačovice, Česko",
    });
  });
});

describe("Kostely a kaple (masses.ts)", () => {
  it("has one church or chapel per village of the parish, in the footer's order", () => {
    expect(parishChurches.map((c) => c.village)).toEqual(parish.villages.map((v) => v.name));
    for (const c of parishChurches) expect(c.building, c.village).not.toBe("");
  });

  it("takes the churches from the venues and links the other chapels to the diocese catalogue", () => {
    expect(parishChurches.map((c) => c.venue)).toEqual([
      "kurim-kostel",
      "moravske-kninice-kostel",
      "jinacovice-kaple",
      "ceska-kaple",
    ]);
    for (const c of parishChurches) {
      for (const chapel of c.chapels ?? [])
        expect(chapel.href, chapel.name).toMatch(/^https:\/\/katalog\.biskupstvi\.cz\//);
    }
  });

  it("links the Česká chapel to its pin, as a search of its name finds another place", () => {
    const ceska = parishChurches.find((c) => c.village === "Česká");
    expect(ceska && venueMapHref(venues[ceska.venue])).toBe(positionMapHref({ lat: 49.2806179, lon: 16.56528 }));
  });
});

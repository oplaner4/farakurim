import { describe, expect, it } from "vitest";
import { venueListChangeProblem, venueListEditProblem } from "./changes";
import { VENUE_LIST, venueRecord } from "../test-helpers/venues";

describe("venueListChangeProblem", () => {
  const [kostel, fara, kaple] = VENUE_LIST;

  it("accepts new venues and new aliases, in any order", () => {
    const sokolovna = venueRecord("ceska-sokolovna", "Sokolovna", "Česká");
    const added = [{ ...fara, aliases: ["areál za farou", "farní zahrada"] }, kostel, kaple, sokolovna];
    expect(venueListChangeProblem(VENUE_LIST, added)).toBeUndefined();
  });

  it("refuses a removed venue, a changed one and a removed alias", () => {
    expect(venueListChangeProblem(VENUE_LIST, [kostel, kaple])).toBe("it removes the venue kurim-fara");
    const moved = { ...fara, address: { ...fara.address, streetAddress: "Jiná 1" } };
    expect(venueListChangeProblem(VENUE_LIST, [kostel, moved, kaple])).toBe("it changes the venue kurim-fara");
    const renamed = { ...kaple, name: "Kaple" };
    expect(venueListChangeProblem(VENUE_LIST, [kostel, fara, renamed])).toBe("it changes the venue ceska-kaple");
    expect(venueListChangeProblem(VENUE_LIST, [{ ...kostel, aliases: [] }, fara, kaple])).toBe(
      'it removes the alias "kostel" of kurim-kostel',
    );
  });
});

describe("venueListEditProblem", () => {
  const [kostel, fara, kaple] = VENUE_LIST;
  const moved = (venue: typeof kostel, streetAddress: string) => ({
    ...venue,
    address: { ...venue.address, streetAddress },
    position: { lat: 49.3, lon: 16.53 },
  });

  it("accepts new venues and aliases, and a venue renamed or moved inside its municipality", () => {
    const sokolovna = venueRecord("ceska-sokolovna", "Sokolovna", "Česká");
    const edited = [moved(kostel, "Jiná 1"), fara, { ...kaple, name: "Kaple", aliases: ["kaplička"] }, sokolovna];
    expect(venueListEditProblem(VENUE_LIST, edited, "kurim-fara")).toBeUndefined();
    expect(
      venueListEditProblem(VENUE_LIST, [kostel, { ...fara, name: "Farní úřad" }, kaple], "kurim-fara"),
    ).toBeUndefined();
  });

  it("refuses a removed venue, another municipality, a removed alias and the parish office's address", () => {
    expect(venueListEditProblem(VENUE_LIST, [kostel, kaple])).toBe("it removes the venue kurim-fara");
    const renamedId = { ...kaple, id: "ceska-kaplicka" };
    expect(venueListEditProblem(VENUE_LIST, [kostel, fara, renamedId])).toBe("it removes the venue ceska-kaple");
    const elsewhere = { ...kaple, address: { ...kaple.address, municipality: "Lelekovice" } };
    expect(venueListEditProblem(VENUE_LIST, [kostel, fara, elsewhere])).toBe(
      "it moves ceska-kaple to another municipality",
    );
    expect(venueListEditProblem(VENUE_LIST, [{ ...kostel, aliases: [] }, fara, kaple])).toBe(
      'it removes the alias "kostel" of kurim-kostel',
    );
    expect(venueListEditProblem(VENUE_LIST, [kostel, moved(fara, "Jiná 1"), kaple], "kurim-fara")).toBe(
      "it changes the address of kurim-fara, the parish office",
    );
  });
});

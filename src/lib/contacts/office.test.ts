import { describe, expect, it } from "vitest";
import type { Venue } from "@/content/types/venues";
import { officeAddress } from "./office";

const fara: Venue = {
  id: "kurim-fara",
  name: "Fara",
  address: { streetAddress: "Křížkovského 55/5", postalCode: "664 34", municipality: "Kuřim", country: "Česko" },
  position: { lat: 49.2965974, lon: 16.526404 },
};

describe("officeAddress", () => {
  it("takes the address and the map from the venue", () => {
    expect(officeAddress("kurim-fara", fara)).toEqual({
      street: "Křížkovského 55/5",
      postalCode: "664 34",
      town: "Kuřim",
      mapEmbed:
        "https://mapy.com/cs/turisticka?l=0&source=coor&id=16.526404%2C49.2965974&x=16.526404&y=49.2965974&z=17&frame=1",
    });
  });

  it("refuses a venue not in the list, and one without a street or a postal code", () => {
    expect(() => officeAddress("kurim-x", undefined)).toThrow("kurim-x is not in the venue list");
    for (const part of ["streetAddress", "postalCode"]) {
      const venue = { ...fara, address: { ...fara.address, [part]: undefined } };
      expect(() => officeAddress("kurim-fara", venue)).toThrow("needs a street address and a postal code");
    }
  });
});

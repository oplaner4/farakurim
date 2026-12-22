import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { carouselSlides, contacts } from "./parish";
import { venues } from "./venues";

// The form of the values is the schema's (src/lib/contacts/schema.ts).

describe("Údaje farnosti (parish.json)", () => {
  it("names the parish office by a venue of the list", () => {
    expect(Object.hasOwn(venues, contacts.venue), contacts.venue).toBe(true);
  });

  it("has every carousel photo in each size", () => {
    const paths = carouselSlides.flatMap(({ file }) =>
      ["sm", "md", "lg"].map((size) => join("public/assets/img/pozadi", size, file)),
    );
    expect(paths.filter((path) => !existsSync(path))).toEqual([]);
  });
});

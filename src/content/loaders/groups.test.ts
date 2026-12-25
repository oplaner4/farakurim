import { describe, expect, it } from "vitest";
import { groupPages } from "./groups";
import { contacts } from "./parish";
import data from "@/content/groups.json";
import { links } from "@/content/site";
import { groupPhotos } from "@/lib/activities/photos";
import type { StoredGroupPage } from "@/lib/activities/schema";

// The texts, the ids and the uploaded files' paths are the schema's rules (src/lib/activities/schema.ts).

describe("Stránky skupin (groups.json)", () => {
  it("serves each group page under Seznam aktivit at its id", () => {
    // The route src/app/aktivity/[group]/ builds /aktivity/<id>/; a different href would link to a 404.
    expect(groupPages.filter((g) => g.href !== `${links.activities}${g.id}/`).map((g) => g.id)).toEqual([]);
  });

  it("builds the photos from their count and the office's address from its venue", () => {
    (data.groups as StoredGroupPage[]).forEach(({ id, photos, where }, i) => {
      const page = groupPages[i];
      expect(page.photos, id).toEqual(photos ? groupPhotos(id, photos) : undefined);
      const address = where?.address;
      expect(page.where?.address, id).toBe(
        typeof address === "object" ? `${address.before ?? ""}${contacts.street}` : address,
      );
    });
  });
});

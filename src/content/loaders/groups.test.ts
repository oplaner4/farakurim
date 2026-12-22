import { describe, expect, it } from "vitest";
import { groupPages } from "./groups";
import { contacts } from "./parish";
import { links } from "@/content/site";
import { groupPhotos } from "@/lib/activities/photos";

// The texts, the ids and the uploaded files' paths are the schema's rules (src/lib/activities/schema.ts).

describe("Stránky skupin (groups.json)", () => {
  it("serves each group page under Seznam aktivit at its id", () => {
    // The route src/app/aktivity/[group]/ builds /aktivity/<id>/; a different href would link to a 404.
    expect(groupPages.filter((g) => g.href !== `${links.activities}${g.id}/`).map((g) => g.id)).toEqual([]);
  });

  it("builds the photos from their count and the office's address from parish.json", () => {
    const page = (id: string) => groupPages.find((g) => g.id === id)!;
    expect(page("schola").photos).toEqual(groupPhotos("schola", 19));
    expect(page("schola").where?.address).toBe(contacts.street);
    expect(page("chramovy_sbor").where?.address).toBe(`zkoušky na faře, ${contacts.street}`);
  });
});

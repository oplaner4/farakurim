import { describe, expect, it } from "vitest";
import { linkGroups } from "./web-links";
import { parish } from "@/content/site";
import { duplicates } from "@/test/content-checks";

// The texts, the https links and the groups' ids are the schema's rules (src/lib/links/schema.ts).

describe("Odkazy (web-links.json)", () => {
  it("lists the parish's villages from site.ts, and each site once", () => {
    expect(linkGroups.some((g) => g.links === parish.villages)).toBe(true);
    expect(duplicates(linkGroups.flatMap((g) => g.links).map((l) => l.href))).toEqual([]);
  });
});

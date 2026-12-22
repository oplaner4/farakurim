import { describe, expect, it } from "vitest";
import { groupPages } from "@/content/loaders/groups";
import { links, navGroups } from "./site";

describe("Menu (site.ts)", () => {
  it("leads every link of the Více menu and Další skupiny to a page of the site", () => {
    const pages = new Set(Object.values(links));
    const hrefs = [...navGroups.flatMap((g) => g.links.map((l) => l.href)), ...groupPages.map((g) => g.href)];
    expect(hrefs.filter((href) => !pages.has(href))).toEqual([]);
  });
});

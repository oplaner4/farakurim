import { describe, expect, it } from "vitest";
import { campTeam, campYears } from "./camp";
import { teamPhoto, yearCover } from "@/lib/camp/photos";

// The years' order and dates, the team's names and roles, the quotes and the contacts are the schema's rules
// (src/lib/camp/schema.ts).

describe("Tábor (camp.json)", () => {
  it("builds the team's photos from their slugs and the covers from the years", () => {
    expect(campTeam.members[0].photo).toEqual(teamPhoto("honza"));
    expect(campYears.filter((y) => y.cover).every((y) => y.cover === yearCover(y.year))).toBe(true);
    expect(campYears.some((y) => y.cover)).toBe(true);
  });
});

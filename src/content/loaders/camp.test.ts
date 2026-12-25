import { describe, expect, it } from "vitest";
import { campTeam, campYears } from "./camp";
import data from "@/content/camp.json";
import { teamPhoto, yearCover } from "@/lib/camp/photos";
import type { StoredCamp } from "@/lib/camp/schema";

// The years' order and dates, the team's names and roles, the quotes and the contacts are the schema's rules
// (src/lib/camp/schema.ts).

describe("Tábor (camp.json)", () => {
  it("builds the team's photos from their slugs and the covers from the years", () => {
    const stored = data as StoredCamp;
    expect(campTeam.members.map((m) => m.photo)).toEqual(
      stored.team.members.map(({ photo }) => (photo ? teamPhoto(photo) : undefined)),
    );
    expect(campYears.map((y) => y.cover)).toEqual(
      stored.years.map(({ year, cover }) => (cover ? yearCover(year) : undefined)),
    );
  });
});

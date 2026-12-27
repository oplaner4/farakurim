import { describe, expect, it } from "vitest";
import { campPage, campTeam, campYears, nextCamp } from "./camp";
import data from "@/content/camp.json";
import { teamPhoto, yearCover } from "@/lib/camp/photos";
import type { StoredCamp } from "@/lib/camp/schema";

// The years' order and dates, the team's names and roles, the quotes and the contacts are the schema's rules
// (src/lib/camp/schema.ts).

describe("Tábor (camp.json)", () => {
  it("holds no placeholder of the sample page", () => {
    // A placeholder text starts with "[" and a letter; JSON's own arrays follow it with a quote or a brace.
    expect(JSON.stringify(data.next)).not.toMatch(/\[\p{L}|odkaz-na-formular|0{9}\/0000/u);
  });

  it("links the year's page exactly when its content exists", () => {
    const { page } = (data as StoredCamp).next;
    expect(campPage !== undefined).toBe(page !== undefined);
    expect(nextCamp.href).toBe(campPage?.href);
  });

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

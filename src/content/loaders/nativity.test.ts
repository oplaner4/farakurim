import { describe, expect, it } from "vitest";
import { nativitySeasons } from "./nativity";
import { seasonPhoto, seasonPhotos } from "@/lib/nativity/photos";

// The seasons' order, days, contest, videos and albums are the schema's rules (src/lib/nativity/schema.ts); whether
// a season's venue exists is the venue list's test.

describe("Betlémy (nativity.json)", () => {
  it("builds the season's photos from their names and the album photos from their count", () => {
    const season = nativitySeasons.find((s) => s.year === 2025)!;
    expect(season.photos).toEqual(seasonPhotos(2025, 12));
    expect(season.photo).toEqual({ ...seasonPhoto(2025, "vystava"), alt: season.photo!.alt });
    expect(season.contest!.candidates[0].photo).toEqual(seasonPhoto(2025, "soutez-1"));
    const next = nativitySeasons.find((s) => s.year === 2026)!;
    expect(next.novelty!.photo).toMatchObject(seasonPhoto(2026, "novinka"));
  });
});

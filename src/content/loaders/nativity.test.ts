import { describe, expect, it } from "vitest";
import { nativitySeasons } from "./nativity";
import data from "@/content/nativity.json";
import { seasonPhoto, seasonPhotos } from "@/lib/nativity/photos";
import type { StoredNativity } from "@/lib/nativity/schema";

// The seasons' order, days, contest, videos and albums are the schema's rules (src/lib/nativity/schema.ts); whether
// a season's venue exists is the venue list's test.

describe("Betlémy (nativity.json)", () => {
  it("builds the season's photos from their names and the album photos from their count", () => {
    (data as StoredNativity).seasons.forEach((stored, i) => {
      const { year } = stored;
      const season = nativitySeasons[i];
      const named = (photo?: { name: string; alt: string }) =>
        photo && { ...seasonPhoto(year, photo.name), alt: photo.alt };
      const byName = ({ photo }: { photo?: string }) => (photo ? seasonPhoto(year, photo) : undefined);
      expect(season.photo, `${year}`).toEqual(named(stored.photo));
      expect(season.novelty?.photo, `${year}`).toEqual(named(stored.novelty?.photo));
      expect(season.prayerPlace?.photo, `${year}`).toEqual(named(stored.prayerPlace?.photo));
      expect(
        season.exhibitors?.map((e) => e.photo),
        `${year}`,
      ).toEqual(stored.exhibitors?.map(byName));
      expect(
        season.contest?.candidates.map((c) => c.photo),
        `${year}`,
      ).toEqual(stored.contest?.candidates.map(byName));
      expect(season.photos, `${year}`).toEqual(stored.photos ? seasonPhotos(year, stored.photos) : undefined);
    });
  });
});

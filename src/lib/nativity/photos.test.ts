import { describe, expect, it } from "vitest";
import { seasonPhoto, seasonPhotos } from "./photos";

describe("seasonPhoto", () => {
  it("names a season's uploaded photo in its two widths by the year and the name", () => {
    expect(seasonPhoto(2025, "foto-3")).toEqual({
      small: "/uploads/betlemy/2025/foto-3-800.webp",
      large: "/uploads/betlemy/2025/foto-3-1600.webp",
    });
  });
});

describe("seasonPhotos", () => {
  it("names the season's album photos foto-1 to foto-<count>", () => {
    expect(seasonPhotos(2025, 2)).toEqual([seasonPhoto(2025, "foto-1"), seasonPhoto(2025, "foto-2")]);
  });
});

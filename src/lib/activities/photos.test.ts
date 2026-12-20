import { describe, expect, it } from "vitest";
import { groupPhotos } from "./photos";

describe("groupPhotos", () => {
  it("names a group's uploaded photos by their number, from 1", () => {
    expect(groupPhotos("schola", 2)).toEqual([
      { small: "/uploads/skupiny/schola/foto-1-nahled.webp", large: "/uploads/skupiny/schola/foto-1.webp" },
      { small: "/uploads/skupiny/schola/foto-2-nahled.webp", large: "/uploads/skupiny/schola/foto-2.webp" },
    ]);
  });

  it("has no photos for a count of 0", () => {
    expect(groupPhotos("schola", 0)).toEqual([]);
  });
});

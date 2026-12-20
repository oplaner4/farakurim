import { describe, expect, it } from "vitest";
import { teamPhoto, yearCover } from "./photos";

describe("teamPhoto", () => {
  it("names a team member's uploaded photo and its preview by the photo's slug", () => {
    expect(teamPhoto("honza")).toEqual({
      small: "/uploads/tabor/vedouci/honza-nahled.webp",
      large: "/uploads/tabor/vedouci/honza.webp",
    });
  });
});

describe("yearCover", () => {
  it("names a camp year's uploaded cover by the year", () => {
    expect(yearCover(2025)).toBe("/uploads/tabor/rocniky/2025.webp");
  });
});

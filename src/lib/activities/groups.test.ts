import { describe, expect, it } from "vitest";
import { groupPhotoSet, otherGroups } from "./groups";

describe("groupPhotoSet", () => {
  const photo = { small: "/a-nahled.webp", large: "/a.webp" };

  it("puts the hero before the grid's photos", () => {
    const hero = { src: "/uvod.webp", small: "/uvod-nahled.webp", alt: "Schola" };
    expect(groupPhotoSet({ hero, photos: [photo] })).toEqual([
      { small: "/uvod-nahled.webp", large: "/uvod.webp" },
      photo,
    ]);
  });

  it("works without a hero or without photos", () => {
    expect(groupPhotoSet({ photos: [photo] })).toEqual([photo]);
    expect(groupPhotoSet({})).toEqual([]);
  });
});

describe("otherGroups", () => {
  const groups = ["a", "b", "c", "d", "e"].map((id) => ({ id }));
  const ids = (list: { id: string }[]) => list.map((g) => g.id);

  it("keeps the list's order without the current group", () => {
    expect(ids(otherGroups(groups, "a"))).toEqual(["b", "c", "d"]);
    expect(ids(otherGroups(groups, "c"))).toEqual(["a", "b", "d"]);
  });

  it("takes the first ones for an unknown id", () => {
    expect(ids(otherGroups(groups.slice(0, 3), "b", 3))).toEqual(["a", "c"]);
    expect(ids(otherGroups(groups, "x"))).toEqual(["a", "b", "c"]);
  });
});

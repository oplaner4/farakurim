import { describe, expect, it } from "vitest";
import type { NativityContestCandidate, NativityExhibitor } from "@/content/types/nativity";
import { candidateAlt, candidateLabel, exhibitorLabel, photoNumber, withPhoto } from "./lightbox";

const photo = { small: "/s.jpg", large: "/l.jpg" };
const candidate = (number: number, withImage = true): NativityContestCandidate => ({
  number,
  className: "3.A",
  school: "ZŠ Kuřim",
  ...(withImage && { photo }),
});

describe("nativity lightbox sets", () => {
  it("numbers only the items with a photo", () => {
    const items = [candidate(1), candidate(2, false), candidate(3)];
    expect(withPhoto(items).map((c) => c.number)).toEqual([1, 3]);
    expect(photoNumber(items, items[0])).toBe(1);
    expect(photoNumber(items, items[1])).toBe(0);
    expect(photoNumber(items, items[2])).toBe(2);
  });

  it("labels a contest entry", () => {
    expect(candidateAlt(candidate(3))).toBe("Soutěžní betlém č. 3: 3.A, ZŠ Kuřim");
    expect(candidateLabel(candidate(3))).toEqual({
      title: "Betlém č. 3",
      caption: "Betlém č. 3 · 3.A · ZŠ Kuřim",
      short: "č. 3 · 3.A",
    });
  });

  it("labels an exhibitor's nativity scene, with the place when there is one", () => {
    const exhibitor: NativityExhibitor = { name: "Bohumil Dušek", place: "z Prahy", tag: "řezba", teaser: "…" };
    expect(exhibitorLabel(exhibitor)).toEqual({
      title: "Bohumil Dušek z Prahy",
      caption: "Bohumil Dušek z Prahy · řezba",
      short: "řezba",
    });
    expect(exhibitorLabel({ ...exhibitor, place: undefined }).title).toBe("Bohumil Dušek");
  });
});

import { describe, expect, it } from "vitest";
import { changedPaths } from "./paths";

describe("changedPaths", () => {
  it("names a changed leaf string", () => {
    expect(changedPaths({ a: { b: "x" } }, { a: { b: "y" } })).toEqual(["a.b"]);
  });

  it("names a changed field of an item in a nested array", () => {
    const before = {
      groups: [{ links: [{ description: "a" }] }, { links: [{ description: "b" }, { description: "c" }] }],
    };
    const after = structuredClone(before);
    after.groups[1].links[0].description = "new";
    expect(changedPaths(before, after)).toEqual(["groups[1].links[0].description"]);
  });

  it("names an added item at the end, not its leaves", () => {
    expect(changedPaths({ meetings: [{ day: "x" }] }, { meetings: [{ day: "x" }, { day: "y" }] })).toEqual([
      "meetings[1]",
    ]);
  });

  it("names a removed item, not its leaves", () => {
    expect(changedPaths({ members: [{ n: 1 }, { n: 2 }] }, { members: [{ n: 1 }] })).toEqual(["members[1]"]);
  });

  it("names an added and a removed object key", () => {
    expect(changedPaths({ a: 1, b: 2 }, { a: 1, c: 3 })).toEqual(["b", "c"]);
  });

  it("names a changed key of an object inside an array", () => {
    expect(changedPaths([{ a: 1, b: 2 }], [{ a: 1, b: 3 }])).toEqual(["[0].b"]);
  });

  it("names a value whose kind changed as one path", () => {
    expect(changedPaths({ a: [1] }, { a: { x: 1 } })).toEqual(["a"]);
  });

  it("caps at 10 paths and counts the rest", () => {
    const before = { list: Array.from({ length: 13 }, () => "a") };
    const after = { list: Array.from({ length: 13 }, () => "b") };
    const paths = changedPaths(before, after);
    expect(paths).toHaveLength(11);
    expect(paths[9]).toBe("list[9]");
    expect(paths[10]).toBe("and 3 more");
  });

  it("gives nothing for equal values", () => {
    expect(changedPaths({ a: [1, { b: 2 }] }, { a: [1, { b: 2 }] })).toEqual([]);
  });
});

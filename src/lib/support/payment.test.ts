import { describe, expect, it } from "vitest";
import { MIN_PROGRESS, projectProgress } from "./payment";

describe("projectProgress", () => {
  it("counts gifts and grants against the budget", () => {
    expect(projectProgress({ budget: 664679, gifts: 57800, grants: 0 })).toEqual({
      raised: 57800,
      ratio: 57800 / 664679,
      bar: 57800 / 664679,
    });
    expect(projectProgress({ budget: 1000, gifts: 200, grants: 300 }).raised).toBe(500);
  });

  it("shows a sliver for a small amount", () => {
    expect(projectProgress({ budget: 330000, gifts: 500, grants: 0 }).bar).toBe(MIN_PROGRESS);
  });

  it("caps at the budget and survives a zero budget", () => {
    expect(projectProgress({ budget: 100, gifts: 150, grants: 0 }).ratio).toBe(1);
    expect(projectProgress({ budget: 0, gifts: 0, grants: 0 })).toEqual({ raised: 0, ratio: 0, bar: MIN_PROGRESS });
  });
});

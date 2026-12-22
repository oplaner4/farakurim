import { describe, expect, it } from "vitest";
import { clockSchema, kebabIdSchema, revSchema, uploadSchema, yearlyBreakSchema } from "./schema";

describe("clockSchema", () => {
  it("is CLOCK's rule", () => {
    expect(clockSchema.safeParse("9:30").success).toBe(true);
    expect(clockSchema.safeParse("9.30").error?.issues[0].message).toBe("must be H:MM");
  });
});

describe("yearlyBreakSchema", () => {
  it("takes real days of the year as MM-DD", () => {
    for (const day of ["07-01", "08-31", "02-29", "11-30", "12-31"])
      expect(yearlyBreakSchema.safeParse({ from: day, to: day }).success, day).toBe(true);
    for (const day of ["7-1", "02-30", "11-31", "13-01", "00-10", "08-00"])
      expect(yearlyBreakSchema.safeParse({ from: "07-01", to: day }).error?.issues[0].message, day).toBe(
        "must be MM-DD",
      );
  });
});

describe("kebabIdSchema", () => {
  it("takes ASCII kebab-case only", () => {
    expect(kebabIdSchema.safeParse("pout-na-vranov-2026").success).toBe(true);
    for (const id of ["Pout", "pout--na", "-pout", "pouť"]) {
      expect(kebabIdSchema.safeParse(id).error?.issues[0].message, id).toBe("must be ASCII kebab-case");
    }
  });
});

describe("uploadSchema", () => {
  it("names the rule", () => {
    expect(uploadSchema.safeParse("/nahrane/plakat.pdf").error?.issues[0].message).toBe("must be a /uploads/… file");
  });
});

describe("revSchema", () => {
  it("takes 2 or more, or nothing", () => {
    expect(revSchema.parse(3)).toBe(3);
    expect(revSchema.parse(undefined)).toBeUndefined();
    expect(revSchema.safeParse(1).success).toBe(false);
    expect(revSchema.safeParse(2.5).success).toBe(false);
  });
});

import { describe, expect, it } from "vitest";
import chronicle from "@/content/chronicle.json";
import { problemPaths } from "@/test/content-checks";
import { chronicleFileSchema } from "./schema";

const copy = () => structuredClone(chronicle);
const check = (file: unknown) => problemPaths(chronicleFileSchema.safeParse(file));

describe("chronicleFileSchema", () => {
  it("accepts the chronicle's file", () => {
    expect(check(chronicle)).toEqual([]);
  });

  it("refuses an unknown key and a blank text", () => {
    const file = copy();
    file.eras[0].entries[0].text = "";
    expect(check({ ...file, x: 1 })).toEqual(["eras.0.entries.0.text", ""]);
  });

  it("refuses a span that does not end after it starts, and a year that is not whole", () => {
    const file = copy();
    file.eras[0].entries[0] = { ...file.eras[0].entries[0], until: file.eras[0].entries[0].year } as never;
    file.eras[0].entries[1].year = 1500.5;
    expect(check(file).sort()).toEqual(["eras.0.entries.0", "eras.0.entries.1.year"]);
  });

  it("refuses entries out of year order, and an era id used twice", () => {
    const file = copy();
    file.eras[1].entries.reverse();
    expect(check(file)).toEqual(["eras.1.entries"]);
    const twice = copy();
    twice.eras.push(twice.eras[0]);
    expect(check(twice)).toEqual([`eras.${twice.eras.length - 1}`]);
  });

  it("refuses a source link that is not https", () => {
    const file = copy();
    const eras = file.eras as { entries: { link?: { href: string } }[] }[];
    const entries = eras.flatMap((era) => era.entries);
    const entry = entries.find((e) => e.link)!;
    entry.link!.href = "ftp://example.com/";
    expect(check(file)).toEqual([expect.stringMatching(/^eras\.\d+\.entries\.\d+\.link\.href$/)]);
  });
});

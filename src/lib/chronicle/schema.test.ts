import { describe, expect, it } from "vitest";
import chronicle from "@/content/chronicle.json";
import { problemPaths } from "@/test/content-checks";
import type { ChronicleEra } from "@/content/types/chronicle";
import { chronicleFileSchema } from "./schema";

// The rules are tested on a small sample, so a change of the real content never breaks them (.claude/rules/tests.md).
const sample: { eras: ChronicleEra[] } = {
  eras: [
    {
      id: "stredovek",
      title: "Středověk",
      entries: [
        { year: 1226, text: "První kostel." },
        { year: 1424, text: "Požár.", link: { label: "Zdroj", href: "https://example.org/" } },
      ],
    },
    {
      id: "novovek",
      title: "Novověk",
      entries: [
        { year: 1766, until: 1772, text: "Přestavba." },
        { year: 1800, text: "Nová fara." },
      ],
    },
  ],
};
const copy = () => structuredClone(sample);
const check = (file: unknown) => problemPaths(chronicleFileSchema.safeParse(file));

describe("chronicleFileSchema", () => {
  it("accepts the chronicle's file", () => {
    expect(check(chronicle)).toEqual([]);
    expect(check(sample)).toEqual([]);
  });

  it("refuses an unknown key and a blank text", () => {
    const file = copy();
    file.eras[0].entries[0].text = "";
    expect(check({ ...file, x: 1 })).toEqual(["eras.0.entries.0.text", ""]);
  });

  it("refuses a span that does not end after it starts, and a year that is not whole", () => {
    const file = copy();
    file.eras[0].entries[0].until = file.eras[0].entries[0].year;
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
    file.eras[0].entries[1].link!.href = "ftp://example.com/";
    expect(check(file)).toEqual(["eras.0.entries.1.link.href"]);
  });
});

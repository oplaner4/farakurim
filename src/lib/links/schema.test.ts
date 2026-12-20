import { describe, expect, it } from "vitest";
import links from "@/content/web-links.json";
import { problemPaths } from "@/test/content-checks";
import { webLinksFileSchema } from "./schema";

const copy = () => structuredClone(links);
const check = (file: unknown) => problemPaths(webLinksFileSchema.safeParse(file));
const listed = (file: ReturnType<typeof copy>) => file.groups.findIndex((g) => Array.isArray(g.links));

describe("webLinksFileSchema", () => {
  it("accepts the links' file", () => {
    expect(check(links)).toEqual([]);
  });

  it("refuses an unknown key and a blank description", () => {
    const file = copy();
    const i = listed(file);
    (file.groups[i].links as { description: string }[])[0].description = " ";
    expect(check({ ...file, x: 1 })).toEqual([`groups.${i}.links.0.description`, ""]);
  });

  it("refuses a link that is not https", () => {
    const file = copy();
    const i = listed(file);
    (file.groups[i].links as { href: string }[])[0].href = "http://example.com/";
    expect(check(file)).toEqual([`groups.${i}.links.0.href`]);
  });

  it("refuses a list the site does not have", () => {
    const file = copy();
    const i = file.groups.findIndex((g) => !Array.isArray(g.links));
    file.groups[i].links = { from: "towns" } as never;
    expect(check(file)).toEqual([`groups.${i}.links`]);
  });

  it("refuses a group id used twice, and a link listed twice", () => {
    const file = copy();
    const i = listed(file);
    const group = file.groups[i].links as unknown[];
    group.push(group[0]);
    expect(check(file)).toEqual([`groups.${i}.links.${group.length - 1}`]);
    const twice = copy();
    twice.groups.push(structuredClone(twice.groups[i]));
    expect(check(twice)).toEqual([`groups.${twice.groups.length - 1}`]);
  });
});

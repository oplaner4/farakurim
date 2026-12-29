import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { ROOT } from "../content-files";
import { addedLinks, linkedUploadsOf, linksProblem } from "./links";

describe("addedLinks", () => {
  it("lists the links after has and before lacks, sorted", () => {
    expect(addedLinks(["/uploads/a.pdf"], ["/uploads/c.pdf", "/uploads/a.pdf", "/uploads/b.pdf"])).toEqual([
      "/uploads/b.pdf",
      "/uploads/c.pdf",
    ]);
  });

  it("is empty when after only loses links", () => {
    expect(addedLinks(["/uploads/a.pdf", "/uploads/b.pdf"], ["/uploads/a.pdf"])).toEqual([]);
  });
});

describe("linksProblem", () => {
  const before = ["/uploads/a.pdf"];

  it("passes the same set of links", () => {
    expect(linksProblem("x", before, () => ["/uploads/a.pdf"])).toBeUndefined();
  });

  it("names a new link", () => {
    expect(linksProblem("x", before, () => ["/uploads/a.pdf", "/uploads/b.pdf"])).toBe(
      "links /uploads/b.pdf, which the site does not link yet",
    );
  });

  it("gives the message of a content that does not load", () => {
    const links = () => {
      throw new Error("groups.json: photos must be a number");
    };
    expect(linksProblem("x", before, links)).toBe("the content does not load: groups.json: photos must be a number");
  });
});

describe("on the real site", () => {
  it("names the group photo a raised count links, on a copy of the site", { timeout: 120_000 }, () => {
    // A copy, so the repo's own content stays as it is for the tests running beside this one.
    const copy = mkdtempSync(join(tmpdir(), "links-"));
    try {
      for (const path of ["src", "scripts", "package.json", "tsconfig.json", "public/.htaccess"]) {
        mkdirSync(join(copy, path, ".."), { recursive: true });
        cpSync(join(ROOT, path), join(copy, path), { recursive: true });
      }
      // A junction needs no special right on Windows; elsewhere the type is ignored.
      symlinkSync(join(ROOT, "node_modules"), join(copy, "node_modules"), "junction");

      const before = linkedUploadsOf(copy);
      expect(linksProblem(copy, before)).toBeUndefined();

      const file = join(copy, "src/content/groups.json");
      const groups = JSON.parse(readFileSync(file, "utf8"));
      const group = groups.groups.find((g: { photos?: number }) => g.photos);
      group.photos += 1;
      writeFileSync(file, JSON.stringify(groups, null, 2));

      expect(linksProblem(copy, before)).toMatch(
        new RegExp(
          `^links /uploads/skupiny/${group.id}/foto-${group.photos}[^ ]*\\.webp, .*, which the site does not link yet$`,
        ),
      );
    } finally {
      rmSync(copy, { recursive: true, force: true });
    }
  });
});

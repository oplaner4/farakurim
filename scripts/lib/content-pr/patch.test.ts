import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { beforeEach, describe, expect, it } from "vitest";
import { canSymlink, freshTempDir, testGit } from "../test-helpers/files";
import { VENUE_LIST, venueRecord } from "../test-helpers/venues";
import { applyContentPatch, hasChange } from "./patch";

describe("applyContentPatch", () => {
  const dir = freshTempDir("content-pr");
  let repo = "";
  const sheets = () => join(repo, "src/content/service-sheets.json");
  const month = () => join(repo, "src/content/news/2026/11.json");
  const venuesFile = () => join(repo, "src/content/venues.json");
  const writeVenues = (venues: unknown[]) => writeFileSync(venuesFile(), `${JSON.stringify({ venues })}\n`);

  beforeEach(() => {
    repo = join(dir(), "repo");
    mkdirSync(join(repo, "src/content/news/2026"), { recursive: true });
    writeFileSync(sheets(), "{}\n");
    writeVenues(VENUE_LIST);
    writeFileSync(join(repo, "package.json"), "{}\n");
    testGit(repo, "init", "-q");
    // A checkout keeps the files as written (Git for Windows turns autocrlf on).
    testGit(repo, "config", "core.autocrlf", "false");
    testGit(repo, "add", "-A");
    testGit(repo, "commit", "-q", "-m", "x");
  });

  /** The patch of the changes `edit` makes (new files included), written outside the repo; the repo is reset after. */
  function patchOf(edit: () => void): string {
    edit();
    testGit(repo, "add", "--intent-to-add", "-A");
    const patch = join(dir(), "content.patch");
    writeFileSync(patch, `${testGit(repo, "diff", "--binary", "HEAD")}\n`);
    testGit(repo, "reset", "-q", "--hard");
    testGit(repo, "clean", "-qfd");
    return patch;
  }

  /** A hand-written patch (a rename, a copy or a mode change `git diff` gives only with options), outside the repo. */
  function writtenPatch(...lines: string[]): string {
    const patch = join(dir(), "written.patch");
    writeFileSync(patch, `${lines.join("\n")}\n`);
    return patch;
  }
  const renameOrCopy = (how: "rename" | "copy", from: string, to: string) =>
    writtenPatch(`diff --git a/${from} b/${to}`, "similarity index 100%", `${how} from ${from}`, `${how} to ${to}`);

  it("refuses a sheet patch that renames site.ts to a content JSON file", () => {
    writeFileSync(join(repo, "src/content/site.ts"), "export {};\n");
    testGit(repo, "add", "-A");
    testGit(repo, "commit", "-q", "-m", "site");
    const patch = renameOrCopy("rename", "src/content/site.ts", "src/content/x.json");
    expect(() => applyContentPatch(repo, "sheet", patch)).toThrow(
      "The change touches more than src/content/*.json (masses.json and parish.json excepted): not applied.",
    );
    expect(existsSync(join(repo, "src/content/site.ts"))).toBe(true);
    expect(existsSync(join(repo, "src/content/x.json"))).toBe(false);
  });

  it("refuses an events patch that renames the service sheets to a news month file", () => {
    const patch = renameOrCopy("rename", "src/content/service-sheets.json", "src/content/news/2027/01.json");
    expect(() => applyContentPatch(repo, "events", patch)).toThrow(
      "The change touches more than the news month files and the venue list: not applied.",
    );
    expect(existsSync(sheets())).toBe(true);
    expect(existsSync(join(repo, "src/content/news/2027/01.json"))).toBe(false);
  });

  it("applies a sheet change to src/content/*.json", () => {
    const patch = patchOf(() => writeFileSync(sheets(), '{"sheets":[]}\n'));
    applyContentPatch(repo, "sheet", patch);
    expect(readFileSync(sheets(), "utf8")).toBe('{"sheets":[]}\n');
  });

  it.each(["masses.json", "parish.json"])("refuses a sheet change of %s, the parish's standing data", (file) => {
    const patch = patchOf(() => writeFileSync(join(repo, "src/content", file), "{}\n"));
    expect(() => applyContentPatch(repo, "sheet", patch)).toThrow("not applied");
    expect(existsSync(join(repo, "src/content", file))).toBe(false);
  });

  it("applies a new news month file for events, but not for a sheet", () => {
    const patch = patchOf(() => writeFileSync(month(), "[]\n"));
    expect(() => applyContentPatch(repo, "sheet", patch)).toThrow("touches more than src/content/*.json");
    applyContentPatch(repo, "events", patch);
    expect(readFileSync(month(), "utf8")).toBe("[]\n");
  });

  it("applies nothing when one path is outside the kind's files", () => {
    const patch = patchOf(() => {
      writeFileSync(sheets(), '{"sheets":[]}\n');
      writeFileSync(join(repo, "package.json"), '{"scripts":{}}\n');
    });
    expect(() => applyContentPatch(repo, "sheet", patch)).toThrow("not applied");
    expect(readFileSync(sheets(), "utf8")).toBe("{}\n");
  });

  it("applies an events change that adds a venue and an alias to the venue list", () => {
    const [kostel, fara, kaple] = VENUE_LIST;
    const sokolovna = venueRecord("ceska-sokolovna", "Sokolovna", "Česká");
    const patch = patchOf(() => {
      writeVenues([kostel, { ...fara, aliases: ["areál za farou", "farní zahrada"] }, kaple, sokolovna]);
      writeFileSync(month(), "[]\n");
    });
    applyContentPatch(repo, "events", patch);
    expect(readFileSync(venuesFile(), "utf8")).toContain("ceska-sokolovna");
  });

  it("applies nothing when the venue list loses or changes a venue, for any kind", () => {
    const [kostel, fara, kaple] = VENUE_LIST;
    const before = readFileSync(venuesFile(), "utf8");
    const removed = patchOf(() => {
      writeVenues([kostel, kaple]);
      writeFileSync(month(), "[]\n");
    });
    expect(() => applyContentPatch(repo, "events", removed)).toThrow(
      "does more than add venues and aliases (it removes the venue kurim-fara): not applied",
    );
    expect(readFileSync(venuesFile(), "utf8")).toBe(before);
    expect(existsSync(month())).toBe(false);
    const changed = patchOf(() => writeVenues([kostel, { ...fara, name: "Farní úřad" }, kaple]));
    expect(() => applyContentPatch(repo, "sheet", changed)).toThrow("it changes the venue kurim-fara");
    expect(readFileSync(venuesFile(), "utf8")).toBe(before);
  });

  it.runIf(canSymlink)("refuses a symlink, even under a content file's name", () => {
    const patch = patchOf(() => symlinkSync("/etc/passwd", join(repo, "src/content/link.json")));
    expect(() => applyContentPatch(repo, "sheet", patch)).toThrow("not applied");
  });

  describe("for a change", () => {
    const content = (name: string) => join(repo, "src/content", name);
    const council = () => content("parish-council.json");
    const issue = { year: 2026, number: 1, note: "" };
    /** Links that never change: the injected `links` of a change that adds none. */
    const sameLinks = () => ["/uploads/a.pdf"];

    beforeEach(() => {
      writeFileSync(council(), '{"members":[]}\n');
      writeFileSync(content("synod.json"), '{"files":[]}\n');
      writeFileSync(content("camp.json"), '{"text":""}\n');
      writeFileSync(content("petrklic.json"), `${JSON.stringify({ intro: "", issues: [issue] })}\n`);
      writeFileSync(content("news/2026/01.json"), "[]\n");
      writeFileSync(content("site.ts"), "export {};\n");
      testGit(repo, "add", "-A");
      testGit(repo, "commit", "-q", "-m", "change files");
    });

    it("applies a change to a file a change mail may change", () => {
      const patch = patchOf(() => writeFileSync(council(), '{"members":["Jan"]}\n'));
      applyContentPatch(repo, "change", patch, sameLinks);
      expect(readFileSync(council(), "utf8")).toBe('{"members":["Jan"]}\n');
    });

    it("applies a change that renames a venue and adds one, and none that removes a venue", () => {
      const [kostel, fara, kaple] = VENUE_LIST;
      const sal = venueRecord("kurim-sal", "Sál", "Kuřim");
      const renamed = patchOf(() => writeVenues([{ ...kostel, name: "Kostel" }, fara, kaple, sal]));
      applyContentPatch(repo, "change", renamed, sameLinks);
      expect(readFileSync(venuesFile(), "utf8")).toContain('"Kostel"');
      testGit(repo, "reset", "-q", "--hard");
      const before = readFileSync(venuesFile(), "utf8");
      const removed = patchOf(() => writeVenues([kostel, fara]));
      expect(() => applyContentPatch(repo, "change", removed, sameLinks)).toThrow(
        "The change is refused (it removes the venue ceska-kaple): not applied.",
      );
      expect(readFileSync(venuesFile(), "utf8")).toBe(before);
    });

    it.each([
      ["the service sheets", "src/content/service-sheets.json"],
      ["a news month file", "src/content/news/2026/01.json"],
      ["site.ts", "src/content/site.ts"],
      ["package.json", "package.json"],
    ])("applies nothing when it also touches %s", (_, path) => {
      const patch = patchOf(() => {
        writeFileSync(council(), '{"members":["Jan"]}\n');
        writeFileSync(join(repo, path), "changed\n");
      });
      expect(() => applyContentPatch(repo, "change", patch, sameLinks)).toThrow(
        "The change touches more than the content files a change may touch: not applied.",
      );
      expect(readFileSync(council(), "utf8")).toBe('{"members":[]}\n');
    });

    it.each<[string, () => void]>([
      ["creates a file", () => writeFileSync(content("new.json"), "{}\n")],
      ["creates a file a change mail may change", () => writeFileSync(content("groups.json"), "{}\n")],
      ["deletes a file", () => rmSync(content("synod.json"))],
      ["renames a file", () => renameSync(content("synod.json"), content("camp.json"))],
    ])("refuses a patch that %s", (_, edit) => {
      const patch = patchOf(edit);
      expect(() => applyContentPatch(repo, "change", patch, sameLinks)).toThrow("not applied");
      expect(existsSync(content("synod.json"))).toBe(true);
      expect(existsSync(content("groups.json"))).toBe(false);
    });

    it.each(["rename", "copy"] as const)("refuses a %s from site.ts to a file a change mail may change", (how) => {
      const patch = renameOrCopy(how, "src/content/site.ts", "src/content/groups.json");
      expect(() => applyContentPatch(repo, "change", patch, sameLinks)).toThrow(
        "The change touches more than the content files a change may touch: not applied.",
      );
      expect(existsSync(content("site.ts"))).toBe(true);
      expect(existsSync(content("groups.json"))).toBe(false);
    });

    it("refuses a mode change of a file a change mail may change", () => {
      const patch = writtenPatch(
        "diff --git a/src/content/synod.json b/src/content/synod.json",
        "old mode 100644",
        "new mode 100755",
      );
      expect(() => applyContentPatch(repo, "change", patch, sameLinks)).toThrow(
        "The change touches more than the content files a change may touch: not applied.",
      );
      expect(testGit(repo, "status", "--porcelain")).toBe("");
    });

    it.runIf(canSymlink)("refuses a symlink under the name of a file a change mail may change", () => {
      const patch = patchOf(() => {
        rmSync(content("synod.json"));
        symlinkSync("/etc/passwd", content("synod.json"));
      });
      expect(() => applyContentPatch(repo, "change", patch, sameLinks)).toThrow("not applied");
      expect(readFileSync(content("synod.json"), "utf8")).toBe('{"files":[]}\n');
    });

    it("reverses a change that links a new uploaded file", () => {
      const patch = patchOf(() => writeFileSync(council(), '{"members":["Jan"]}\n'));
      let calls = 0;
      const links = () => (calls++ === 0 ? ["/uploads/a.pdf"] : ["/uploads/a.pdf", "/uploads/b.pdf"]);
      expect(() => applyContentPatch(repo, "change", patch, links)).toThrow(
        "The change is refused (links /uploads/b.pdf, which the site does not link yet): not applied.",
      );
      expect(readFileSync(council(), "utf8")).toBe('{"members":[]}\n');
    });

    it("reverses a change after which the content does not load", () => {
      const patch = patchOf(() => writeFileSync(council(), '{"members":1}\n'));
      let calls = 0;
      const links = () => {
        if (calls++ === 0) return ["/uploads/a.pdf"];
        throw new Error("parish-council.json: members: expected array");
      };
      expect(() => applyContentPatch(repo, "change", patch, links)).toThrow(
        "The change is refused (the content does not load: parish-council.json: members: expected array): not applied.",
      );
      expect(readFileSync(council(), "utf8")).toBe('{"members":[]}\n');
    });

    it("reverses a change to a Petrklíč issue", () => {
      const before = readFileSync(content("petrklic.json"), "utf8");
      const patch = patchOf(() =>
        writeFileSync(
          content("petrklic.json"),
          `${JSON.stringify({ intro: "", issues: [{ ...issue, note: "x" }] })}\n`,
        ),
      );
      expect(() => applyContentPatch(repo, "change", patch, sameLinks)).toThrow(
        "The change is refused (it changes the Petrklíč issues, which a content change may not (parish-correct-petrklic)): not applied.",
      );
      expect(readFileSync(content("petrklic.json"), "utf8")).toBe(before);
    });

    it("applies a change to the Petrklíč texts around the issues", () => {
      const patch = patchOf(() =>
        writeFileSync(content("petrklic.json"), `${JSON.stringify({ intro: "Nový", issues: [issue] })}\n`),
      );
      applyContentPatch(repo, "change", patch, sameLinks);
      expect(readFileSync(content("petrklic.json"), "utf8")).toContain("Nový");
    });
  });
});

describe("hasChange", () => {
  const dir = freshTempDir("content-pr");

  it("is false for a missing or empty patch", () => {
    expect(hasChange(join(dir(), "none.patch"))).toBe(false);
    writeFileSync(join(dir(), "empty.patch"), "");
    expect(hasChange(join(dir(), "empty.patch"))).toBe(false);
    writeFileSync(join(dir(), "some.patch"), "diff");
    expect(hasChange(join(dir(), "some.patch"))).toBe(true);
  });
});

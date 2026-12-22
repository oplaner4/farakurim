import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { ROOT } from "../content-files";
import { readJsonFile } from "@/lib/shared/json-file";
import { CHANGE_FILES, LEFT_OUT, changeFile, changeNames } from "./files";

const contentJson = readdirSync(join(ROOT, "src/content")).filter((f) => f.endsWith(".json"));

describe("CHANGE_FILES", () => {
  it("covers every JSON content file, in scope or left out", () => {
    const listed = [...Object.keys(CHANGE_FILES), ...LEFT_OUT].sort();
    expect(listed).toEqual([...contentJson].sort());
  });

  it("keeps the left-out files out of scope", () => {
    expect(LEFT_OUT.filter((f) => f in CHANGE_FILES)).toEqual([]);
  });

  it.each(Object.entries(CHANGE_FILES))("%s: its tests exist and its schema accepts the file", (file, entry) => {
    for (const test of entry.tests) expect(existsSync(join(ROOT, test)), test).toBe(true);
    expect(() => readJsonFile(join(ROOT, "src/content", file), entry.schema)).not.toThrow();
  });

  it("changes the schedule exceptions and the venues through their commands only", () => {
    expect(CHANGE_FILES["schedule-exceptions.json"]?.command).toBe("pnpm add-exception");
    expect(CHANGE_FILES["venues.json"]?.command).toBe("pnpm venue");
    expect(Object.values(CHANGE_FILES).filter((f) => f.command)).toHaveLength(2);
  });
});

describe("the parish-change-content skill", () => {
  const skill = readFileSync(join(ROOT, ".claude/skills/parish-change-content/SKILL.md"), "utf8");
  /** The files of its table of files in scope: the rows that start with a file name. */
  const tabled = [...skill.matchAll(/^\| `([\w-]+\.json)`/gm)].map((m) => m[1]);

  it("names every file in scope in its table, and only those", () => {
    expect([...tabled].sort()).toEqual(Object.keys(CHANGE_FILES).sort());
  });

  it("lists no left-out file as changeable", () => {
    expect(tabled.filter((file) => LEFT_OUT.includes(file))).toEqual([]);
  });
});

describe("changeFile", () => {
  it("finds a file in scope by its repo path", () => {
    expect(changeFile("src/content/parish-council.json")?.name).toBe("the parish council");
  });

  it.each(["src/content/news/2026/01.json", "src/content/service-sheets.json", "src/content/../site.ts"])(
    "knows nothing of %s",
    (path) => {
      expect(changeFile(path)).toBeUndefined();
    },
  );
});

describe("changeNames", () => {
  it("names one, two and many files", () => {
    expect(changeNames(["src/content/parish-council.json"])).toBe("the parish council");
    expect(changeNames(["src/content/parish-council.json", "src/content/groups.json"])).toBe(
      "the parish council and the group pages",
    );
    expect(changeNames(["src/content/camp.json", "src/content/groups.json", "src/content/synod.json"])).toBe(
      "3 content files",
    );
  });
});

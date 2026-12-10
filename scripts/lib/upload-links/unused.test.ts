import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { freshTempDir } from "../test-helpers/files";
import { byFolder, formatSize, stagedFiles, unusedFiles } from "./unused";

const tempDir = freshTempDir("unused-uploads");

/** Writes `bytes` bytes to `rel` under `dir`, creating its folder. */
function stage(dir: string, rel: string, bytes: number) {
  mkdirSync(join(dir, rel, ".."), { recursive: true });
  writeFileSync(join(dir, rel), Buffer.alloc(bytes));
}

describe("stagedFiles and unusedFiles", () => {
  it("lists the staged files as the site links them, and those no link names", () => {
    stage(tempDir(), "aktuality/a.pdf", 10);
    stage(tempDir(), "fotogalerie/x-2026/foto-1-800.webp", 20);
    stage(tempDir(), "porady_bohosluzeb/2026-10-04-porad-bohosluzeb.pdf", 30);
    const staged = stagedFiles(tempDir());
    expect(staged).toEqual([
      { link: "/uploads/aktuality/a.pdf", bytes: 10 },
      { link: "/uploads/fotogalerie/x-2026/foto-1-800.webp", bytes: 20 },
      { link: "/uploads/porady_bohosluzeb/2026-10-04-porad-bohosluzeb.pdf", bytes: 30 },
    ]);
    expect(unusedFiles(staged, ["/uploads/aktuality/a.pdf", "/uploads/elsewhere.pdf"]).map((f) => f.link)).toEqual([
      "/uploads/fotogalerie/x-2026/foto-1-800.webp",
      "/uploads/porady_bohosluzeb/2026-10-04-porad-bohosluzeb.pdf",
    ]);
  });
});

describe("byFolder", () => {
  it("totals the files of each folder", () => {
    const files = [
      { link: "/uploads/b/2.pdf", bytes: 2 },
      { link: "/uploads/a/1.pdf", bytes: 1 },
      { link: "/uploads/b/3.pdf", bytes: 3 },
    ];
    expect(byFolder(files)).toEqual([
      { folder: "/uploads/a", count: 1, bytes: 1 },
      { folder: "/uploads/b", count: 2, bytes: 5 },
    ]);
  });
});

describe("formatSize", () => {
  it("writes decimal units, one decimal below 100", () => {
    expect([980, 14_500, 412_000, 9_800_000, 1_100_000_000].map(formatSize)).toEqual([
      "980 B",
      "14.5 kB",
      "412 kB",
      "9.8 MB",
      "1.1 GB",
    ]);
  });
});

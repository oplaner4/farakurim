import { describe, expect, it } from "vitest";
import { byFolder, formatSize, parseServerList, unusedFiles } from "./unused";

describe("parseServerList and unusedFiles", () => {
  it("reads the server's files with their sizes, and finds those no link names", () => {
    const files = parseServerList(
      [
        "30 /uploads/porady_bohosluzeb/2026-10-04-porad-bohosluzeb.pdf",
        "10 /uploads/aktuality/a.pdf",
        "20 /uploads/fotogalerie/x-2026/foto-1-800.webp",
        "",
      ].join("\n"),
    );
    expect(files).toEqual([
      { link: "/uploads/aktuality/a.pdf", bytes: 10 },
      { link: "/uploads/fotogalerie/x-2026/foto-1-800.webp", bytes: 20 },
      { link: "/uploads/porady_bohosluzeb/2026-10-04-porad-bohosluzeb.pdf", bytes: 30 },
    ]);
    expect(unusedFiles(files, ["/uploads/aktuality/a.pdf", "/uploads/elsewhere.pdf"]).map((f) => f.link)).toEqual([
      "/uploads/fotogalerie/x-2026/foto-1-800.webp",
      "/uploads/porady_bohosluzeb/2026-10-04-porad-bohosluzeb.pdf",
    ]);
  });

  it("refuses a line in another form, naming it", () => {
    for (const line of ["/uploads/a.pdf", "x /uploads/a.pdf", "10 uploads/a.pdf", "find: unknown predicate `-printf'"])
      expect(() => parseServerList(`10 /uploads/b.pdf\n${line}\n`)).toThrow(
        `unexpected line in the server's list of uploads: ${line}`,
      );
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

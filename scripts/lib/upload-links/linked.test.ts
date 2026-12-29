import { globSync, readFileSync } from "node:fs";
import { join, sep } from "node:path";
import ts from "typescript";
import { describe, expect, it } from "vitest";
import { albums } from "@/content/loaders/gallery";
import { ALBUM_PHOTO_WIDTHS } from "@/lib/gallery/albums";
import { serviceSheetsFileSchema } from "@/lib/services/schema";
import { toSheet } from "@/lib/services/service-sheet";
import { readJsonFile } from "@/lib/shared/json-file";
import { UPLOADS_PATH } from "@/lib/shared/uploads";
import { ROOT } from "../content-files";
import {
  CONTENT_READERS,
  hasUploadLink,
  collectLinks,
  contentModules,
  htaccessLinks,
  LINK_BUILDERS,
  linkedUploads,
  withAlbumWidths,
} from "./linked";

const links = (value: unknown) => {
  const into = new Set<string>();
  collectLinks(value, into, "test");
  return [...into].sort();
};

describe("collectLinks", () => {
  it("finds the links in nested strings, HTML, Maps and Sets", () => {
    const value = {
      poster: { src: "/uploads/aktuality/a-plakat-poster.webp" },
      attachments: [{ file: "/uploads/aktuality/a-plakat.pdf" }],
      body: '<p>Viz <a href="/uploads/aktuality/b.pdf">přihláška</a> a <a href="/kontakty/">kontakty</a>.</p>',
      byId: new Map([["x", "/uploads/skupiny/x.jpg"]]),
      tags: new Set(["/uploads/zvuk/c.mp3"]),
      other: ["https://example.com/wp-content/uploads/2022/x.pdf", 3, null, undefined, true],
    };
    expect(links(value)).toEqual([
      "/uploads/aktuality/a-plakat-poster.webp",
      "/uploads/aktuality/a-plakat.pdf",
      "/uploads/aktuality/b.pdf",
      "/uploads/skupiny/x.jpg",
      "/uploads/zvuk/c.mp3",
    ]);
  });

  it("visits a shared or cyclic object once", () => {
    const shared: Record<string, unknown> = { file: "/uploads/a.pdf" };
    shared.self = shared;
    expect(links([shared, shared])).toEqual(["/uploads/a.pdf"]);
  });

  it("refuses a function, naming where it is, as its links cannot be listed", () => {
    expect(() => collectLinks({ poster: () => "/uploads/a.pdf" }, new Set(), "src/content/x.ts: camp")).toThrow(
      "src/content/x.ts: camp[0] is a function",
    );
  });
});

describe("withAlbumWidths", () => {
  it("adds every srcset width of an album photo and keeps the other links", () => {
    const photo = "/uploads/fotogalerie/mikulas-2026/foto-3";
    expect([...withAlbumWidths(new Set([`${photo}-800.webp`, "/uploads/a.pdf"]))].sort()).toEqual(
      [...ALBUM_PHOTO_WIDTHS.map((w) => `${photo}-${w}.webp`), "/uploads/a.pdf"].sort(),
    );
  });
});

describe("htaccessLinks", () => {
  it("reads the redirects' targets and skips the comments", () => {
    const text = [
      "# Old: /uploads/petrklic/old.pdf",
      "  RewriteRule ^petrklic/pdf/?$ /uploads/petrklic/2026-1/petrklic-2026-1.pdf? [R=301,L]",
    ].join("\n");
    expect(htaccessLinks(text)).toEqual(["/uploads/petrklic/2026-1/petrklic-2026-1.pdf"]);
  });
});

describe("linkedUploads (the repo's content)", async () => {
  const linked = await linkedUploads(ROOT);

  it("lists sorted, unique uploads", () => {
    expect(linked).toEqual([...new Set(linked)].sort());
    expect(linked.every((link) => link.startsWith(UPLOADS_PATH))).toBe(true);
  });

  it("walks every content module except the tests and the types", () => {
    const modules = contentModules(ROOT);
    expect(modules).toContain("loaders/news.ts");
    expect(modules.some((m) => m.endsWith(".test.ts") || m.startsWith("types/"))).toBe(false);
    expect(Object.keys(CONTENT_READERS).every((m) => modules.includes(m))).toBe(true);
  });

  it("has each service sheet's PDF and each album photo in every width", () => {
    const sheets = readJsonFile(join(ROOT, "src/content/service-sheets.json"), serviceSheetsFileSchema).sheets;
    expect(linked).toEqual(expect.arrayContaining(sheets.map((s) => toSheet(s).pdfUrl)));
    const photos = albums.flatMap((a) => a.photos ?? []);
    const widths = photos.flatMap((p) => ALBUM_PHOTO_WIDTHS.map((w) => p.large.replace(/-1600\.webp$/, `-${w}.webp`)));
    expect(linked).toEqual(expect.arrayContaining(widths));
  });
});

/** Whether the source `text` names UPLOADS_PATH in its code, or in a string or template text (comments aside). */
function usesUploadsPath(file: string, text: string): boolean {
  const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, false, ts.ScriptKind.TSX);
  let found = false;
  const visit = (node: ts.Node) => {
    if (ts.isImportDeclaration(node)) return;
    if (ts.isIdentifier(node) && node.text === "UPLOADS_PATH") found = true;
    if ((ts.isStringLiteralLike(node) || ts.isTemplateLiteralToken(node)) && hasUploadLink(node.text)) found = true;
    if (!found) ts.forEachChild(node, visit);
  };
  visit(source);
  return found;
}

describe("the site's upload links outside src/content/", () => {
  it("are built only by the files linkedUploads() knows how to see", () => {
    const files = globSync("src/**/*.{ts,tsx}", { cwd: ROOT })
      .map((file) => file.replaceAll(sep, "/"))
      .filter((file) => !file.startsWith("src/content/") && !/\.test\.tsx?$/.test(file));
    const builders = files.filter((file) => usesUploadsPath(file, readFileSync(join(ROOT, file), "utf8"))).sort();
    // A new file here builds links linkedUploads() does not see: move the links into src/content/, or teach
    // linkedUploads() to list them and add the file to LINK_BUILDERS.
    expect(builders).toEqual(Object.keys(LINK_BUILDERS).sort());
  });

  it("are found by the guard in code and strings, never in comments", () => {
    expect(usesUploadsPath("a.ts", 'import { UPLOADS_PATH } from "x";\n// "/uploads/a.pdf"\n')).toBe(false);
    expect(usesUploadsPath("a.ts", "const a = `${UPLOADS_PATH}a.pdf`;")).toBe(true);
    expect(usesUploadsPath("a.tsx", 'const a = <a href="/uploads/a.pdf" />;')).toBe(true);
    expect(usesUploadsPath("a.ts", 'const a = "/uploads/a.pdf";')).toBe(true);
    expect(usesUploadsPath("a.ts", 'const a = "https://example.com/wp-content/uploads/a.pdf";')).toBe(false);
  });
});

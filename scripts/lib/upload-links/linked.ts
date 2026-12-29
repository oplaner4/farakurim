// The uploaded files the site links: every UPLOADS_PATH link in the content's exported values, the service sheets'
// PDFs (computed from their records), the album photos in every width their srcset names, and the redirects of
// public/.htaccess. A value the walk cannot see into (an exported function) throws instead of being skipped, so a link
// is never left out unnoticed.

import { globSync, readFileSync } from "node:fs";
import { join, sep } from "node:path";
import { pathToFileURL } from "node:url";
import { ALBUM_PHOTO, ALBUM_PHOTO_WIDTHS } from "@/lib/gallery/albums";
import { serviceSheetsFileSchema } from "@/lib/services/schema";
import { toSheet } from "@/lib/services/service-sheet";
import { readJsonFile } from "@/lib/shared/json-file";
import { UPLOAD_EXTENSIONS, UPLOADS_PATH } from "@/lib/shared/uploads";

/**
 * Where a root-relative UPLOADS_PATH link starts: not inside another URL, so another site's
 * "https://example.com/wp-content/uploads/x.pdf" is not one.
 */
const LINK_START = `(?<![A-Za-z0-9._~%/:-])${UPLOADS_PATH}`;

/** Whether `text` holds a root-relative UPLOADS_PATH link (or the start of one). */
export const hasUploadLink = (text: string) => new RegExp(LINK_START).test(text);

/** An uploaded-file link anywhere in a text: "/uploads/aktuality/x-plakat.pdf", also inside HTML or a redirect. */
export const UPLOAD_LINK = new RegExp(
  `${LINK_START}[A-Za-z0-9._/%-]+\\.(?:${UPLOAD_EXTENSIONS.map((e) => e.slice(1)).join("|")})\\b`,
  "g",
);

/**
 * The exported functions of the content that hold no links (they read the files the data comes from), by module
 * (relative to src/content/). Any other exported function throws: export the data it returns instead.
 */
export const CONTENT_READERS: Record<string, string[]> = {
  "loaders/news.ts": ["monthFiles", "monthFile", "readMonth", "readMonths", "readEvents"],
};

/**
 * The files outside src/content/ that build UPLOADS_PATH links, each with how linkedUploads() sees what it builds. A
 * file that uses UPLOADS_PATH and is not here fails the scripts' tests (linked.test.ts).
 */
export const LINK_BUILDERS: Record<string, string> = {
  "src/lib/shared/uploads.ts": "defines UPLOADS_PATH and the link rules",
  "src/lib/shared/schema.ts": "checks links, builds none",
  "src/lib/shared/html.ts": "checks the HTML texts' links, builds none",
  "src/lib/gallery/albums.ts": "album photos are stored in gallery.json; their srcset widths are added",
  "src/lib/petrklic/issues.ts": "the issues' URLs are in the exported petrklicIssues",
  "src/lib/services/service-sheet.ts": "the sheets' PDFs are computed by toSheet() here",
  "src/lib/activities/photos.ts": "the group photos are in the exported groupPages (loaders/groups.ts)",
  "src/lib/camp/photos.ts": "the team's photos and the years' covers are in the exported campTeam and campYears",
  "src/lib/nativity/photos.ts": "the seasons' photos are in the exported nativitySeasons",
  "src/lib/nativity/schema.ts": "checks the video posters' folder, builds none",
};

/** Adds every upload link in `value` (strings, arrays, objects, Maps and Sets, however nested) to `into`. */
export function collectLinks(value: unknown, into: Set<string>, where: string, seen = new WeakSet<object>()): void {
  if (typeof value === "string") {
    for (const [link] of value.matchAll(UPLOAD_LINK)) into.add(link);
  } else if (typeof value === "function") {
    throw new Error(`${where} is a function, whose links cannot be listed: export the data it returns instead`);
  } else if (value && typeof value === "object") {
    if (seen.has(value)) return;
    seen.add(value);
    const entries = value instanceof Map || value instanceof Set ? [...value.values()] : Object.values(value);
    entries.forEach((v, i) => collectLinks(v, into, `${where}[${i}]`, seen));
  }
}

/** Each album photo in `links` in every width its srcset names (albumSrcSet()), as the site links all of them. */
export function withAlbumWidths(links: Set<string>): Set<string> {
  const all = new Set(links);
  for (const link of links) {
    const base = ALBUM_PHOTO.exec(link)?.[1];
    if (base) for (const width of ALBUM_PHOTO_WIDTHS) all.add(`${base}-${width}.webp`);
  }
  return all;
}

/**
 * The content modules of `root`: src/content/**\/*.ts without the tests and the types, relative to src/content/, with
 * `/` on Windows too, as CONTENT_READERS names them.
 */
export const contentModules = (root: string) =>
  globSync("**/*.ts", { cwd: join(root, "src/content") })
    .map((file) => file.replaceAll(sep, "/"))
    .filter((file) => !file.endsWith(".test.ts") && !file.startsWith("types/"))
    .sort();

/** The upload links in the lines of an .htaccess that are not comments. */
export const htaccessLinks = (text: string) =>
  text
    .split("\n")
    .filter((line) => !line.trimStart().startsWith("#"))
    .flatMap((line) => [...line.matchAll(UPLOAD_LINK)].map(([link]) => link));

/** Every upload the site in `root` links, sorted. Throws on an exported content function no reader list names. */
export async function linkedUploads(root: string): Promise<string[]> {
  const links = new Set<string>();
  for (const file of contentModules(root)) {
    const exports: Record<string, unknown> = await import(pathToFileURL(join(root, "src/content", file)).href);
    const readers = CONTENT_READERS[file] ?? [];
    for (const [name, value] of Object.entries(exports)) {
      if (name === "default" || (typeof value === "function" && readers.includes(name))) continue;
      collectLinks(value, links, `src/content/${file}: ${name}`);
    }
  }
  const sheets = readJsonFile(join(root, "src/content/service-sheets.json"), serviceSheetsFileSchema).sheets;
  collectLinks(sheets.map(toSheet), links, "src/content/service-sheets.json");
  for (const link of htaccessLinks(readFileSync(join(root, "public/.htaccess"), "utf8"))) links.add(link);
  return [...withAlbumWidths(links)].sort();
}

// Renders the WebP images of uploaded content: event posters for the Aktuality pages (design/DESIGN.md §11, §13) and
// the Petrklíč cover and viewer pages (§17–18), reads a PDF's page count and text and cuts pages out of it. PDF pages
// are rendered with poppler, images resized with sharp. Requires pdftoppm, pdfinfo, pdftotext, pdfseparate and
// pdfunite (poppler-utils) for PDFs.

import { execFileSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, extname, join } from "node:path";
import sharp from "sharp";
import { issueFiles } from "@/lib/petrklic/issues";

// 2× the largest poster box (EventPoster on the detail page, 360 × 460 px from lg): object-contain fills its width
// with any poster wider than 360:460, so that width, not the height, sets the size.
export const POSTER_WIDTH = 720;
export const POSTER_QUALITY = 78;
export const PETRKLIC_WIDTH = 600; // 2× the largest cover and viewer page (300 px)
export const PETRKLIC_QUALITY = 72;
export const ALBUM_PHOTO_QUALITY = 80; // album photos and camp covers, close to Zonerama's JPEGs

// stderr is piped, so the font warnings of poppler builds without fonts stay quiet; a failure still reports it.
const poppler = (tool: string, args: string[]) => execFileSync(tool, args, { encoding: "utf8", stdio: "pipe" });

/** The number of pages of `pdf`. */
export function pdfPageCount(pdf: string): number {
  const match = /^Pages:\s+(\d+)/m.exec(poppler("pdfinfo", [pdf]));
  if (!match) throw new Error(`pdfinfo found no page count in ${pdf}`);
  return Number(match[1]);
}

/** The text of the first page of `pdf`. */
export const pdfFirstPageText = (pdf: string) => poppler("pdftotext", ["-l", "1", pdf, "-"]);

/** The text of each page of `pdf`. */
export const pdfPageTexts = (pdf: string) => poppler("pdftotext", [pdf, "-"]).split("\f").slice(0, pdfPageCount(pdf));

/** Pages `first`..`last` of `pdf` as the PDF `dest`. */
export function extractPdfPages(pdf: string, [first, last]: [number, number], dest: string) {
  const tmp = mkdtempSync(join(tmpdir(), "pages-"));
  try {
    poppler("pdfseparate", ["-f", `${first}`, "-l", `${last}`, pdf, join(tmp, "p-%d.pdf")]);
    const pages = Array.from({ length: last - first + 1 }, (_, i) => join(tmp, `p-${first + i}.pdf`));
    mkdirSync(dirname(dest), { recursive: true });
    if (pages.length === 1) copyFileSync(pages[0], dest);
    else poppler("pdfunite", [...pages, dest]);
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
}

/**
 * `input` (an image file or its bytes) as a WebP at `dest`, at most `width` px wide, turned upright by its EXIF orientation and on
 * white where it is transparent. Returns the WebP's size.
 */
export async function toWebp(
  input: string | Buffer,
  dest: string,
  { width, quality }: { width: number; quality: number },
) {
  mkdirSync(dirname(dest), { recursive: true });
  // A buffer, not the path: sharp would keep the file open, and Windows then cannot delete or replace it.
  const info = await sharp(typeof input === "string" ? readFileSync(input) : input)
    .autoOrient()
    .resize({ width, withoutEnlargement: true })
    .flatten({ background: "#ffffff" })
    .webp({ quality, effort: 6 })
    .toFile(dest);
  return { width: info.width, height: info.height };
}

/**
 * Renders pages `first`..`last` of `pdf` as images with the pdftoppm `options` (the size, and the format: `-png` or
 * `-tiff`) and hands each to `onPage` with its page number, in page order. Returns what `onPage` returned.
 */
export async function withPdfPages<T>(
  pdf: string,
  [first, last]: [number, number],
  options: string[],
  onPage: (image: string, page: number) => Promise<T>,
): Promise<T[]> {
  const tmp = mkdtempSync(join(tmpdir(), "images-"));
  try {
    poppler("pdftoppm", ["-f", `${first}`, "-l", `${last}`, ...options, pdf, join(tmp, "p")]);
    const results = [];
    // pdftoppm names the pages p-1.png, p-01.png or p-001.png (or .tif), padded to the page count's digits.
    for (const file of readdirSync(tmp).sort()) {
      const page = /^p-0*(\d+)\.(png|tif)$/.exec(file)?.[1];
      if (page) results.push(await onPage(join(tmp, file), Number(page)));
    }
    return results;
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
}

/** Renders pages `first`..`last` of `pdf`, `width` px wide, to the WebP `dest(page)` of each page. */
const pdfToWebp = (
  pdf: string,
  range: [number, number],
  dest: (page: number) => string,
  options: { width: number; quality: number },
) =>
  withPdfPages(pdf, range, ["-scale-to-x", String(options.width), "-scale-to-y", "-1", "-png"], (png, page) =>
    toWebp(png, dest(page), options),
  );

/** An event poster (page 1 of a PDF, or an image) as a WebP at `dest`. Returns its size. */
export async function renderPoster(src: string, dest: string) {
  const options = { width: POSTER_WIDTH, quality: POSTER_QUALITY };
  if (extname(src).toLowerCase() !== ".pdf") return toWebp(src, dest, options);
  const [size] = await pdfToWebp(src, [1, 1], () => dest, options);
  return size;
}

/**
 * The images of the Petrklíč issue `pdf`, next to it in its folder: cover.webp and, with `pages`, every page as
 * pages/<n>.webp (the old pages are removed first). Returns the page count.
 */
export async function renderPetrklic(pdf: string, { pages = false } = {}) {
  if (!existsSync(pdf)) throw new Error(`missing ${pdf}`);
  const issueDir = dirname(pdf);
  const count = pdfPageCount(pdf);
  const options = { width: PETRKLIC_WIDTH, quality: PETRKLIC_QUALITY };
  await pdfToWebp(pdf, [1, 1], () => join(issueDir, issueFiles.cover), options);
  if (pages) {
    rmSync(join(issueDir, issueFiles.pages), { recursive: true, force: true });
    await pdfToWebp(pdf, [1, count], (page) => join(issueDir, issueFiles.page(page)), options);
  }
  return count;
}

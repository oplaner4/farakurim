// Reads the QR codes on an event's files (every page of a PDF, or an image) and compares the links they lead to with
// the event's links, so a link printed only as a QR code (a registration form, a web page) is not left out. A file
// that is neither a PDF nor an image has no codes to read. Requires pdftoppm (poppler-utils) for a PDF.

import { readFileSync } from "node:fs";
import { extname } from "node:path";
import sharp from "sharp";
import { readBarcodes } from "zxing-wasm/reader";
import type { EventLink } from "@/content/types/news";
import { withPdfPages } from "../images";
import { next, tell } from "../output";
import { POSTER_EXTENSIONS } from "./event-poster";

/** A QR code read from a file: its text and, in a PDF, its page. */
export type QrCode = { text: string; page?: number };

/** A file whose QR codes are read, under the label it is attached with. */
export type LabelledFile = { src: string; label: string };

// A PDF page is rendered 2500 px on its long side (about 210 dpi on A4, 150 dpi on A3): a code 2 cm wide on A4
// (25 to 33 modules) gets 5 to 6 px per module, enough to read it, and a larger poster has larger codes. An
// uncompressed TIFF, as compressing a page this large into a PNG takes many times longer than rendering it.
const PDF_PAGE = ["-scale-to", "2500", "-tiff"];

/** The valid QR codes in the image `file` (PNG, JPG, WebP or TIFF), turned upright by its EXIF orientation. */
async function imageCodes(file: string): Promise<string[]> {
  // A buffer, not the path: sharp would keep the file open, and Windows then cannot delete or replace it.
  const { data, info } = await sharp(readFileSync(file))
    .autoOrient()
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const pixels = { data: new Uint8ClampedArray(data), width: info.width, height: info.height } as ImageData;
  const results = await readBarcodes(pixels, { formats: ["QRCode"] });
  return results.filter((r) => r.isValid).map((r) => r.text);
}

/** The QR codes on `src`, each once (at its first page), in page order; none for a file that is no PDF or image. */
export async function readQrCodes(src: string): Promise<QrCode[]> {
  const ext = extname(src).toLowerCase();
  if (!POSTER_EXTENSIONS.has(ext)) return [];
  const pages =
    ext === ".pdf"
      ? await withPdfPages(src, [1, Number.MAX_SAFE_INTEGER], PDF_PAGE, async (image, page) =>
          (await imageCodes(image)).map((text) => ({ text, page })),
        )
      : [(await imageCodes(src)).map((text) => ({ text }))];
  const codes = pages.flat();
  return codes.filter((code, i) => codes.findIndex((c) => c.text === code.text) === i);
}

/** Whether a QR code's text is a link that belongs in an event's links (a web address or an e-mail). */
const isLink = (text: string) => /^(https?|mailto):/i.test(text.trim());

/** A link compared as a URL: the scheme and host in lower case, without a trailing slash. */
function comparable(href: string) {
  try {
    return new URL(href.trim()).href.replace(/\/$/, "");
  } catch {
    return href.trim();
  }
}

/**
 * One line per QR code on `files`: a link already in `links`, a link missing from them (with what to do about it) or a
 * code that is not a link.
 */
export async function qrCodeLines(files: LabelledFile[], links: EventLink[] = []): Promise<string[]> {
  const known = new Set(links.map((l) => comparable(l.href)));
  const lines: string[] = [];
  let missing = false;
  for (const { src, label } of files) {
    for (const { text, page } of await readQrCodes(src)) {
      const where = `the QR code on ${label}${page ? ` (page ${page})` : ""}`;
      if (!isLink(text)) lines.push(tell(`${where} holds ${JSON.stringify(text)}, which is not a link`));
      else if (known.has(comparable(text))) lines.push(`${where} leads to ${text}, in links`);
      else {
        missing = true;
        lines.push(tell(`${where} leads to ${text}, which is not in links`));
      }
    }
  }
  if (missing)
    lines.push(next("put each link a QR code leads to into links with a readable label, or say why it stays out"));
  return lines;
}

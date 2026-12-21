// PDF and DOCX fixtures for the script tests, and whether the tools that read them are installed.

import { spawnSync } from "node:child_process";
import { strToU8, zipSync } from "fflate";
import QRCode from "qrcode";

/** Whether poppler's tools are installed; the PDF tests skip without them. */
export const hasPoppler = !spawnSync("pdfinfo", ["-v"]).error;

/**
 * A minimal PDF (A4 pages, Helvetica) with one item per page: a line of ASCII text, or a QR code of `qr` drawn as
 * filled squares (2 pt modules, about 2 cm wide).
 */
export function pdfWithText(pages: (string | { qr: string })[]): Buffer {
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    `<< /Type /Pages /Kids [${pages.map((_, i) => `${4 + 2 * i} 0 R`).join(" ")}] /Count ${pages.length} >>`,
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
  ];
  pages.forEach((page, i) => {
    const content = typeof page === "string" ? `BT /F1 24 Tf 72 720 Td (${page}) Tj ET` : qrSquares(page.qr);
    objects.push(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R >> >> /Contents ${5 + 2 * i} 0 R >>`,
      `<< /Length ${content.length} >>\nstream\n${content}\nendstream`,
    );
  });
  let pdf = "%PDF-1.4\n";
  const offsets = objects.map((object, i) => {
    const offset = pdf.length;
    pdf += `${i + 1} 0 obj\n${object}\nendobj\n`;
    return offset;
  });
  const xref = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  pdf += offsets.map((offset) => `${String(offset).padStart(10, "0")} 00000 n \n`).join("");
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return Buffer.from(pdf, "latin1");
}

/** The PDF content stream of a QR code of `text`, its top left corner at (100, 600). */
function qrSquares(text: string) {
  const { size, data } = QRCode.create(text, {}).modules;
  const squares = [...data].flatMap((dark, i) =>
    dark ? [`${100 + (i % size) * 2} ${600 - Math.floor(i / size) * 2} 2 2 re`] : [],
  );
  return `${squares.join(" ")} f`;
}

/** Whether LibreOffice is installed; the DOCX conversion tests skip without it. */
export const hasSoffice = !spawnSync("soffice", ["--version"]).error;

const escapeXml = (text: string) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** WordprocessingML for the DOCX fixtures: a run, a paragraph of runs and a table of cells of paragraphs. */
export const wordml = {
  run: (text: string, { bold = false, italic = false } = {}) =>
    `<w:r>${bold || italic ? `<w:rPr>${bold ? "<w:b/>" : ""}${italic ? "<w:i/>" : ""}</w:rPr>` : ""}<w:t xml:space="preserve">${escapeXml(text)}</w:t></w:r>`,
  /** A paragraph of runs; a plain string is one run. */
  p: (...runs: string[]) => `<w:p>${runs.map((r) => (r.startsWith("<w:") ? r : wordml.run(r))).join("")}</w:p>`,
  /** A table cell of `lines`, merged with the cells below it ("restart") or into the one above ("continue"). */
  cell: (lines: string[], merge?: "restart" | "continue") =>
    `<w:tc>${merge ? `<w:tcPr><w:vMerge${merge === "restart" ? ' w:val="restart"' : ""}/></w:tcPr>` : ""}${(lines.length ? lines : [""]).map((l) => wordml.p(l)).join("")}</w:tc>`,
  /** A table: rows of cells, each cell its lines as paragraphs, or a `cell()`. */
  table: (rows: (string[] | string)[][]) =>
    `<w:tbl>${rows
      .map((cells) => `<w:tr>${cells.map((c) => (typeof c === "string" ? c : wordml.cell(c))).join("")}</w:tr>`)
      .join("")}</w:tbl>`,
  /** An inline image (a run) of the image under relationship `id` (see docxWithBody's `images`), with `alt` text. */
  image: (id: string, alt: string) =>
    `<w:r><w:drawing><wp:inline><wp:docPr id="1" name="Obrázek" descr="${escapeXml(alt)}"/><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic><pic:blipFill><a:blip r:embed="${id}"/></pic:blipFill></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r>`,
};

/**
 * A DOCX whose body is `body` (WordprocessingML), with external links and PNG images (`word/media/<id>.png`) by
 * relationship id.
 */
export function docxWithBody(
  body: string,
  links: Record<string, string> = {},
  images: Record<string, Uint8Array> = {},
): Buffer {
  const w = "http://schemas.openxmlformats.org/wordprocessingml/2006/main";
  const r = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
  const drawing = [
    'xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing"',
    'xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"',
    'xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"',
  ].join(" ");
  const rels = [
    ...Object.entries(links).map(
      ([id, url]) =>
        `<Relationship Id="${id}" Type="${r}/hyperlink" Target="${escapeXml(url)}" TargetMode="External"/>`,
    ),
    ...Object.keys(images).map((id) => `<Relationship Id="${id}" Type="${r}/image" Target="media/${id}.png"/>`),
  ].join("");
  const media = Object.fromEntries(Object.entries(images).map(([id, png]) => [`word/media/${id}.png`, png]));
  const xml = (text: string) => strToU8(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>${text}`);
  return Buffer.from(
    zipSync({
      "[Content_Types].xml": xml(
        `<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>`,
      ),
      "_rels/.rels": xml(
        `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${r}/officeDocument" Target="word/document.xml"/></Relationships>`,
      ),
      "word/_rels/document.xml.rels": xml(
        `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${rels}</Relationships>`,
      ),
      "word/document.xml": xml(
        `<w:document xmlns:w="${w}" xmlns:r="${r}" ${drawing}><w:body>${body}</w:body></w:document>`,
      ),
      ...media,
    }),
  );
}

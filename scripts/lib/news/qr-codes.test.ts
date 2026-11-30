import { writeFileSync } from "node:fs";
import { join } from "node:path";
import QRCode from "qrcode";
import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { hasPoppler, pdfWithText } from "../test-helpers/documents";
import { freshTempDir } from "../test-helpers/files";
import { qrCodeLines, readQrCodes } from "./qr-codes";

const dir = freshTempDir("qr-codes");

/** A JPG poster `name` with a QR code of each of `texts`, side by side on a coloured background. */
async function posterWithCodes(name: string, texts: string[]) {
  const codes = await Promise.all(texts.map((text) => QRCode.toBuffer(text, { width: 160 })));
  const file = join(dir(), name);
  await sharp({ create: { width: 900, height: 400, channels: 3, background: { r: 240, g: 210, b: 160 } } })
    .composite(codes.map((input, i) => ({ input, left: 40 + i * 300, top: 120 })))
    .jpeg()
    .toFile(file);
  return file;
}

describe("readQrCodes", { timeout: 30_000 }, () => {
  it("reads every code on an image, each once", async () => {
    const file = await posterWithCodes("plakat.jpg", ["https://bit.ly/prihlaska", "mailto:fara@example.cz"]);
    expect(await readQrCodes(file)).toEqual([{ text: "https://bit.ly/prihlaska" }, { text: "mailto:fara@example.cz" }]);
    const twice = await posterWithCodes("twice.jpg", ["https://example.cz/", "https://example.cz/"]);
    expect(await readQrCodes(twice)).toEqual([{ text: "https://example.cz/" }]);
  });

  it("finds nothing on an image without a code or in a file that is no image or PDF", async () => {
    expect(await readQrCodes(await posterWithCodes("plain.jpg", []))).toEqual([]);
    const mp3 = join(dir(), "zaznam.mp3");
    writeFileSync(mp3, "not audio");
    expect(await readQrCodes(mp3)).toEqual([]);
  });

  it.skipIf(!hasPoppler)("reads the codes on every page of a PDF, with the page", async () => {
    const pdf = join(dir(), "program.pdf");
    writeFileSync(
      pdf,
      pdfWithText([
        "Program",
        { qr: "https://forms.gle/abc" },
        { qr: "https://forms.gle/abc" },
        { qr: "WIFI:S:fara;;" },
      ]),
    );
    expect(await readQrCodes(pdf)).toEqual([
      { text: "https://forms.gle/abc", page: 2 },
      { text: "WIFI:S:fara;;", page: 4 },
    ]);
  });
});

describe("qrCodeLines", { timeout: 30_000 }, () => {
  it("says which link is in links, which is missing and which code is no link", async () => {
    const poster = await posterWithCodes("plakat.jpg", ["HTTPS://Example.cz/prihlaska/", "https://bit.ly/x"]);
    const other = await posterWithCodes("info.jpg", ["tel:+420123456789"]);
    const files = [
      { src: poster, label: "Plakát" },
      { src: other, label: "Informace" },
    ];
    expect(await qrCodeLines(files, [{ label: "Přihláška", href: "https://example.cz/prihlaska" }])).toEqual([
      "the QR code on Plakát leads to HTTPS://Example.cz/prihlaska/, in links",
      "tell: the QR code on Plakát leads to https://bit.ly/x, which is not in links",
      'tell: the QR code on Informace holds "tel:+420123456789", which is not a link',
      "next: put each link a QR code leads to into links with a readable label, or say why it stays out",
    ]);
  });

  it("prints nothing for files without codes", async () => {
    expect(await qrCodeLines([{ src: await posterWithCodes("plain.jpg", []), label: "Plakát" }])).toEqual([]);
  });
});

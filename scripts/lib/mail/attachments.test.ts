import { describe, expect, it } from "vitest";
import { attachmentFile } from "./attachments";

describe("attachmentFile", () => {
  it("numbers the attachment from 01 and writes its name in ASCII under the given extension", () => {
    expect(attachmentFile(0, "Plakát průvodu.PDF", ".pdf")).toBe("01-plakat-pruvodu.pdf");
    expect(attachmentFile(11, "foto.JPEG", ".jpg")).toBe("12-foto.jpg");
  });

  it("falls back to a neutral name and keeps a name without an extension whole", () => {
    expect(attachmentFile(1, "ěščř.png", ".png")).toBe("02-escr.png");
    expect(attachmentFile(2, "???.png", ".png")).toBe("03-priloha.png");
    expect(attachmentFile(0, "oznameni", ".pdf")).toBe("01-oznameni.pdf");
  });
});

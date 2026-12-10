import { describe, expect, it } from "vitest";
import {
  isImageFile,
  photoFromHash,
  photoHash,
  thumbStart,
  videoFromHash,
  videoHash,
  zoomLabel,
  zoomStep,
} from "./lightbox";

describe("poster zoom", () => {
  it("labels the fitted size and percentages", () => {
    expect(zoomLabel(1)).toBe("Celý");
    expect(zoomLabel(1.5)).toBe("150 %");
    expect(zoomLabel(1.734)).toBe("173 %");
  });

  it("steps through 1, 1.5, 2 and 3 and stops at the ends", () => {
    expect(zoomStep(1, 1)).toBe(1.5);
    expect(zoomStep(1.5, 1)).toBe(2);
    expect(zoomStep(3, 1)).toBe(3);
    expect(zoomStep(1.7, 1)).toBe(2);
    expect(zoomStep(1.7, -1)).toBe(1.5);
    expect(zoomStep(1, -1)).toBe(1);
    expect(zoomStep(4, -1)).toBe(3);
  });
});

describe("lightbox files and thumbnails", () => {
  it("opens images, not PDFs", () => {
    expect(isImageFile("/uploads/aktuality/plakat.png")).toBe(true);
    expect(isImageFile("/uploads/aktuality/plakat.JPG")).toBe(true);
    expect(isImageFile("/uploads/aktuality/plakat.pdf")).toBe(false);
    expect(isImageFile("/uploads/aktuality/zaznam.mp3")).toBe(false);
  });

  it("centres the thumbnail strip inside the album", () => {
    expect(thumbStart(2, 12, 9)).toBe(0);
    expect(thumbStart(6, 12, 9)).toBe(2);
    expect(thumbStart(11, 12, 9)).toBe(3);
    expect(thumbStart(3, 5, 9)).toBe(0);
  });
});

describe("photo hash", () => {
  it("round-trips a photo number", () => {
    expect(photoHash(3)).toBe("#foto-3");
    expect(photoFromHash(photoHash(3), 19)).toBe(2);
  });

  it("ignores other hashes and photos out of range", () => {
    expect(photoFromHash("", 19)).toBeNull();
    expect(photoFromHash("#foto-0", 19)).toBeNull();
    expect(photoFromHash("#foto-20", 19)).toBeNull();
    expect(photoFromHash("#obsah", 19)).toBeNull();
    expect(photoFromHash("#foto-1.5", 19)).toBeNull();
    expect(photoFromHash("#foto-", 19)).toBeNull();
  });

  it("links and reads another set of photos apart from the page's photos", () => {
    expect(photoHash(3, "soutez")).toBe("#soutez-3");
    expect(photoFromHash("#soutez-3", 5, "soutez")).toBe(2);
    expect(photoFromHash("#soutez-3", 5)).toBeNull();
    expect(photoFromHash("#foto-3", 5, "soutez")).toBeNull();
    expect(photoFromHash("#soutez", 5, "soutez")).toBeNull();
  });

  it("links and reads the videos apart from the photos", () => {
    expect(videoHash(2)).toBe("#video-2");
    expect(videoFromHash(videoHash(2), 3)).toBe(1);
    expect(videoFromHash("#video-4", 3)).toBeNull();
    expect(videoFromHash(photoHash(2), 3)).toBeNull();
    expect(photoFromHash(videoHash(2), 3)).toBeNull();
  });
});

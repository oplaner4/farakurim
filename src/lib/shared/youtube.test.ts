import { describe, expect, it } from "vitest";
import { formatDuration, youtubeEmbedUrl } from "./youtube";

describe("formatDuration", () => {
  it.each([
    [142, "2:22"],
    [59, "0:59"],
    [600, "10:00"],
    [65, "1:05"],
  ])("%i s → %s", (seconds, expected) => {
    expect(formatDuration(seconds)).toBe(expected);
  });
});

describe("youtubeEmbedUrl", () => {
  it("plays from youtube-nocookie.com and starts at once", () => {
    expect(youtubeEmbedUrl("abc")).toBe("https://www.youtube-nocookie.com/embed/abc?autoplay=1&rel=0");
  });
});

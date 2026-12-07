import { describe, expect, it } from "vitest";
import { isReelUrl, reelEmbedUrl } from "./videos";

describe("Instagram reels", () => {
  it("accepts only clean reel URLs", () => {
    expect(isReelUrl("https://www.instagram.com/reel/DgN60e5uij-/")).toBe(true);
    expect(isReelUrl("https://www.instagram.com/reel/DgN60e5uij-/?igsh=abc")).toBe(false);
    expect(isReelUrl("https://www.instagram.com/reel/DgN60e5uij-")).toBe(false);
    expect(isReelUrl("https://www.instagram.com/p/DgN60e5uij-/")).toBe(false);
    expect(isReelUrl("http://www.instagram.com/reel/DgN60e5uij-/")).toBe(false);
  });

  it("embeds a reel with Instagram's player", () => {
    expect(reelEmbedUrl("https://www.instagram.com/reel/DgN60e5uij-/")).toBe(
      "https://www.instagram.com/reel/DgN60e5uij-/embed",
    );
  });
});

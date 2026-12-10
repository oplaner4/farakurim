import { describe, expect, it } from "vitest";
import { synodFiles } from "./synod";
import { duplicates } from "@/test/content-checks";
import { isUpload } from "@/lib/shared/uploads";

describe("Synoda (synod.ts)", () => {
  it("links each file once, under /uploads/", () => {
    expect(duplicates(synodFiles.map((f) => f.href))).toEqual([]);
    expect(synodFiles.filter((f) => !isUpload(f.href))).toEqual([]);
  });
});

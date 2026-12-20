import { describe, expect, it } from "vitest";
import { nativePriests } from "./native-priests";
import { localHrefs } from "@/test/content-checks";
import { isUpload } from "@/lib/shared/uploads";

// Each priest named once is the schema's rule (src/lib/parish/schema.ts).

describe("Kněží – rodáci (native-priests.json)", () => {
  it("links files under /uploads/", () => {
    const hrefs = nativePriests.flatMap((p) => localHrefs(p.html ?? ""));
    expect(hrefs.filter((href) => !isUpload(href))).toEqual([]);
  });
});

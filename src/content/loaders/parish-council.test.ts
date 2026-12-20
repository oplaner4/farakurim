import { describe, expect, it } from "vitest";
import { councilMeetings } from "./parish-council";
import { localHrefs } from "@/test/content-checks";
import { isUpload } from "@/lib/shared/uploads";

// The term, the members and the order of the meetings are the schema's rules (src/lib/parish/schema.ts).

describe("Pastorační rada (parish-council.json)", () => {
  it("links the reports' files under /uploads/", () => {
    const hrefs = councilMeetings.flatMap((m) => localHrefs(m.html));
    expect(hrefs.filter((href) => !isUpload(href))).toEqual([]);
  });
});

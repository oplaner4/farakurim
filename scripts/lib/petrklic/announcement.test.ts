import { describe, expect, it } from "vitest";
import type { PetrklicRecord } from "@/content/types/petrklic";
import { newsEvent } from "@/test/fixtures";
import { announcementId, correctedAnnouncement, draftAnnouncement, findAnnouncements } from "./announcement";

const issue = (fields: Partial<PetrklicRecord> = {}): PetrklicRecord => ({
  year: 2026,
  number: 2,
  pageCount: 36,
  ...fields,
});

describe("announcementId", () => {
  it("is petrklic-<issue id>, with the start year when the issue's year differs", () => {
    expect(announcementId("2026-2", "2026-06-14")).toBe("petrklic-2026-2");
    expect(announcementId("2026-4", "2027-01-08")).toBe("petrklic-2026-4-2027");
    expect(announcementId("2026-3-mimoradne", "2026-09-01")).toBe("petrklic-2026-3-mimoradne");
  });
});

describe("draftAnnouncement", () => {
  it("drafts a long-term event for three months with the cover as poster and the PDF attached", () => {
    expect(draftAnnouncement(issue(), 21_913_779, "2026-06-14")).toEqual({
      id: "petrklic-2026-2",
      title: "Petrklíč 2/2026",
      start: "2026-06-14",
      end: "2026-09-14",
      text: "Právě vyšlo nové vydání farního zpravodaje Petrklíč.",
      longTerm: true,
      poster: { src: "/uploads/petrklic/2026-2/cover.webp", alt: "Obálka Petrklíče 2/2026" },
      attachments: [
        { label: "Petrklíč 2/2026", file: "/uploads/petrklic/2026-2/petrklic-2026-2.pdf", size: 21_913_779 },
      ],
    });
  });

  it("names a special issue by its note and ends on the month's last day when the date has none", () => {
    const draft = draftAnnouncement(issue({ number: 3, note: "mimořádné" }), 1000, "2026-11-30");
    expect(draft).toMatchObject({
      id: "petrklic-2026-3-mimoradne",
      title: "Petrklíč 3/2026 (mimořádné)",
      end: "2027-02-28",
      poster: { src: "/uploads/petrklic/2026-3-mimoradne/cover.webp" },
    });
  });
});

describe("findAnnouncements and correctedAnnouncement", () => {
  const announcement = draftAnnouncement(issue(), 1000, "2026-06-14");
  const legacy = newsEvent({
    id: "petrklic-2026-2-stary",
    attachments: [{ label: "Petrklíč 2/2026", file: "/uploads/petrklic/2026-2/petrklic-2026-2.pdf" }],
  });

  it("finds the events linking the issue's PDF or cover, not another issue's", () => {
    const events = [newsEvent(), announcement, legacy];
    expect(findAnnouncements(events, issue()).map((e) => e.id)).toEqual(["petrklic-2026-2", "petrklic-2026-2-stary"]);
    expect(findAnnouncements(events, issue({ number: 1 }))).toEqual([]);
    expect(findAnnouncements(events, issue({ rev: 2 }))).toEqual([]);
  });

  it("links a corrected PDF's new folder and its size, keeping the rest", () => {
    const filled = { ...announcement, lead: "Velikonoční číslo.", body: "<p>Z obsahu</p>" };
    expect(correctedAnnouncement(filled, issue(), issue({ rev: 2 }), 2000)).toEqual({
      ...filled,
      poster: { src: "/uploads/petrklic/2026-2-r2/cover.webp", alt: "Obálka Petrklíče 2/2026" },
      attachments: [{ label: "Petrklíč 2/2026", file: "/uploads/petrklic/2026-2-r2/petrklic-2026-2.pdf", size: 2000 }],
    });
  });

  it("names the issue's new number but keeps the event's id", () => {
    const corrected = correctedAnnouncement(announcement, issue(), issue({ number: 3 }), 1000);
    expect(corrected).toMatchObject({
      id: "petrklic-2026-2",
      title: "Petrklíč 3/2026",
      poster: { src: "/uploads/petrklic/2026-3/cover.webp", alt: "Obálka Petrklíče 3/2026" },
      attachments: [{ label: "Petrklíč 3/2026", file: "/uploads/petrklic/2026-3/petrklic-2026-3.pdf" }],
    });
  });

  it("gives an older announcement without a poster only the new PDF", () => {
    expect(correctedAnnouncement(legacy, issue(), issue({ rev: 2 }), 5)).toEqual({
      ...legacy,
      attachments: [{ label: "Petrklíč 2/2026", file: "/uploads/petrklic/2026-2-r2/petrklic-2026-2.pdf", size: 5 }],
    });
  });
});

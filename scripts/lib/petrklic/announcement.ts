// The event announcing a Petrklíč issue on the Aktuality page, drafted from the issue: its cover is the poster and its
// PDF the attachment, and the lead and a summary of the issue are left to fill in. It is a long-term event
// (`longTerm: true`), so it stays out of the calendars and has no "Přidat do kalendáře". A corrected issue moves to a
// new folder (or id): its announcement is then drafted again with the new PDF and cover and the issue's new label,
// under the event's own id (the id is the event's URL and never changes).

import { addMonths } from "date-fns";
import type { NewsEvent } from "@/content/types/news";
import type { PetrklicRecord } from "@/content/types/petrklic";
import type { IsoDate } from "@/content/types/shared";
import { issueLabel, toIssue } from "@/lib/petrklic/issues";
import { newsEventSchema } from "@/lib/news/schema";
import { parseOrThrow } from "@/lib/shared/parse";
import { inPrague, pragueDate, pragueDateTime } from "@/lib/shared/prague";

/** The announcement's text on the cards, as the parish has worded it since 2025. */
export const ANNOUNCEMENT_TEXT = "Právě vyšlo nové vydání farního zpravodaje Petrklíč.";

/** How long the announcement stays among the long-term events: issues come out about every three months. */
export const ANNOUNCEMENT_MONTHS = 3;

/**
 * The announcement's id: "petrklic-2026-2", as the parish's earlier announcements; an issue announced in a later year
 * than its own ("petrklic-2026-4-2027") takes that year too, as every event id holds its start year.
 */
export function announcementId(id: string, start: IsoDate): string {
  const year = start.slice(0, 4);
  const base = `petrklic-${id}`;
  return base.split("-").includes(year) ? base : `${base}-${year}`;
}

const posterAlt = (record: PetrklicRecord) => `Obálka Petrklíče ${issueLabel(record)}`;
const attachmentLabel = (record: PetrklicRecord) => `Petrklíč ${issueLabel(record)}`;

/** The draft announcement of the issue `record` (its PDF `size` bytes), released `today`. */
export function draftAnnouncement(record: PetrklicRecord, size: number, today: IsoDate): NewsEvent {
  const issue = toIssue(record);
  const end = pragueDate(addMonths(pragueDateTime(today, "12:00"), ANNOUNCEMENT_MONTHS, { in: inPrague }));
  return parseOrThrow(
    newsEventSchema,
    {
      id: announcementId(issue.id, today),
      title: attachmentLabel(record),
      start: today,
      end,
      text: ANNOUNCEMENT_TEXT,
      longTerm: true,
      poster: { src: issue.cover, alt: posterAlt(record) },
      attachments: [{ label: attachmentLabel(record), file: issue.pdfUrl, size }],
    },
    "the draft event",
  );
}

/** The events linking the issue `record`'s PDF or cover: its announcement, and any older one with the PDF attached. */
export function findAnnouncements(events: NewsEvent[], record: PetrklicRecord): NewsEvent[] {
  const { pdfUrl, cover } = toIssue(record);
  return events.filter((e) => e.poster?.src === cover || e.attachments?.some((a) => a.file === pdfUrl));
}

/**
 * The announcement `event` of the issue `from`, corrected for the issue `to` (its PDF `size` bytes): the new PDF and
 * cover in place of the old, and the issue's new label ("2/2026") in place of the old in the title, the PDF's label and
 * the poster's alt. The id and everything else stay.
 */
export function correctedAnnouncement(
  event: NewsEvent,
  from: PetrklicRecord,
  to: PetrklicRecord,
  size: number,
): NewsEvent {
  const old = toIssue(from);
  const issue = toIssue(to);
  const relabel = (text: string) => text.replaceAll(issueLabel(from), issueLabel(to));
  return parseOrThrow(
    newsEventSchema,
    {
      ...event,
      title: relabel(event.title),
      ...(event.poster && {
        poster: event.poster.src === old.cover ? { src: issue.cover, alt: relabel(event.poster.alt) } : event.poster,
      }),
      ...(event.attachments && {
        attachments: event.attachments.map((a) =>
          a.file === old.pdfUrl ? { label: relabel(a.label), file: issue.pdfUrl, size } : a,
        ),
      }),
    },
    "the corrected event",
  );
}

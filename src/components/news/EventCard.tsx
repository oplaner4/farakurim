import { clsx } from "clsx";
import type { NewsEvent } from "@/content/types/news";
import { eventDateBlock, fileType, formatEventWhen } from "@/lib/shared/czech";
import { eventHref, type EventTagKind, eventTags } from "@/lib/news/events";
import { eventProgress, isCancelled, isPast } from "@/lib/news/timing";
import { posterAlt } from "@/lib/news/posters";
import { pragueDate } from "@/lib/shared/prague";
import { isImageFile } from "@/lib/shared/lightbox";
import { externalLinkAttrs } from "@/lib/shared/links";
import { PinIcon } from "@/components/ui/icons/contact-icons";
import { FileIcon } from "@/components/ui/icons/media-icons";
import { ExternalLinkIcon } from "@/components/ui/icons/navigation-icons";
import { POSTER_TINTS, PosterPlaceholder } from "@/components/ui/PosterPlaceholder";
import { EventNoteLine } from "./EventNoteLine";
import { PosterLink } from "@/components/ui/PosterLink";

const tagStyles: Record<EventTagKind, string> = {
  now: "bg-magenta text-white",
  cancelled: "bg-ink text-bg",
  blue: "bg-blue-tint text-blue-ink",
  orange: "bg-orange-tint text-orange-ink-deep",
  magenta: "bg-magenta-tint text-magenta-ink",
  grey: "bg-surface text-ink-2",
};

/** Anchor of an event on the Aktuality page ("Načíst další" focuses it). */
export const eventAnchor = (id: string) => `akce-${id}`;

type Props = {
  event: NewsEvent;
  /** The current instant (`useNow()`): the tags and the date block follow the event's times. */
  now: number;
  /** Position in the list, picks the poster tint. */
  index: number;
  /** Beyond the current page: hidden until "Načíst další aktuality" (shown by the <noscript> style without JS). */
  more: boolean;
};

/**
 * Mobile: date block + title/meta in a row, then text, tags and actions (the content column is `contents`,
 * so its children wrap in the card's row). Tablet/desktop: date block · content column · poster.
 */
export function EventCard({ event, now, index, more }: Props) {
  const date = eventDateBlock(event);
  const when = formatEventWhen(event);
  const tags = eventTags(event, now);
  const actions = [
    ...(event.attachments ?? []).map((a) => ({ ...a, href: a.file, type: fileType(a.file) })),
    ...(event.links ?? []).map((l) => ({ ...l, type: undefined })),
  ];
  const past = isPast(event, pragueDate(now));
  const running = eventProgress(event, now)?.kind === "now";
  // Cancelled (§11.9): grey struck date, greyscale poster, full opacity as the news is still current.
  const cancelled = isCancelled(event);

  return (
    <article
      id={eventAnchor(event.id)}
      tabIndex={-1}
      data-more={more || undefined}
      aria-labelledby={`${eventAnchor(event.id)}-nazev`}
      className={clsx(
        "relative flex flex-wrap gap-x-3.5 gap-y-3 rounded-20 border border-line bg-raised p-4",
        "md:flex-nowrap md:items-start md:gap-5 md:rounded-24 md:p-5 lg:gap-7 lg:rounded-28 lg:p-6",
        past && "opacity-72",
        more && "hidden",
      )}
    >
      <span
        aria-hidden="true"
        className={clsx(
          "flex h-17 w-15 shrink-0 flex-col items-center justify-center rounded-12 text-center leading-display",
          "md:h-20 md:w-18 md:rounded-14 lg:h-24 lg:w-22 lg:rounded-16",
          cancelled ? "bg-surface text-muted" : running ? "bg-magenta text-white" : "bg-magenta-tint text-magenta-ink",
        )}
      >
        <span className={clsx("text-17 font-bold md:text-19 lg:text-22", cancelled && "line-through")}>{date.top}</span>
        <span className="text-12 md:text-13 lg:text-14">{date.bottom}</span>
      </span>

      <div className="max-md:contents md:flex md:min-w-0 md:flex-1 md:flex-col md:gap-2 lg:gap-2.5">
        {tags.length > 0 && (
          <ul className="flex flex-wrap gap-1.5 max-md:order-1 max-md:basis-full">
            {tags.map((tag) => (
              <li
                key={tag.label}
                className={clsx(
                  "rounded-full px-2.5 py-0.75 text-13 font-bold lg:px-3 lg:text-14",
                  tagStyles[tag.kind],
                )}
              >
                {tag.label}
              </li>
            ))}
          </ul>
        )}

        <div className="flex min-w-0 flex-col gap-1 max-md:flex-1 md:gap-2 lg:gap-2.5">
          <h4
            id={`${eventAnchor(event.id)}-nazev`}
            className="text-17 leading-card font-bold md:text-20 lg:text-24 lg:leading-snug lg:tracking-heading"
          >
            {/* Stretched link: its ::after covers the card, so a click anywhere opens the detail page and hovering
                the card underlines the title; the action buttons sit above it (DESIGN.md §11.5). */}
            <a
              href={eventHref(event)}
              className="text-ink no-underline after:absolute after:inset-0 after:rounded-20 hover:text-ink hover:underline md:after:rounded-24 lg:after:rounded-28"
            >
              {event.title}
            </a>
          </h4>
          <p className="flex flex-col gap-1 text-14 text-ink-2 md:flex-row md:flex-wrap md:gap-x-4 md:text-15 lg:gap-x-5 lg:text-16">
            <span className={clsx(cancelled && "line-through")}>
              {when.time ? `${when.date} · ${when.time}` : when.date}
            </span>
            {event.place && (
              <span className="flex items-center gap-1.5 text-muted">
                <PinIcon size={15} className="shrink-0" />
                {event.place}
              </span>
            )}
          </p>
        </div>

        <EventNoteLine event={event} className="max-md:basis-full lg:max-w-170" />

        <p className="text-15 text-ink-2 max-md:line-clamp-3 max-md:basis-full md:text-16 lg:max-w-170 lg:text-17">
          {event.text}
        </p>

        {actions.length > 0 && (
          <ul className="flex flex-wrap gap-2 max-md:order-2 max-md:basis-full md:pt-1">
            {actions.map((action, k) => {
              const className = clsx(
                "flex min-h-11 items-center gap-1.5 rounded-12 bg-surface px-3.5 text-14 font-bold text-ink no-underline hover:text-ink md:text-15 lg:px-4",
                action.type === undefined ? "hover:bg-blue-tint" : "hover:bg-magenta-tint",
              );
              const content = (
                <>
                  {action.type === undefined ? (
                    <ExternalLinkIcon size={16} className="shrink-0 text-blue-ink" />
                  ) : (
                    <FileIcon size={16} className="shrink-0 text-magenta-ink" />
                  )}
                  {action.label}
                  {action.type && <span className="font-normal text-muted">{action.type}</span>}
                </>
              );
              return (
                <li key={action.href} className="relative">
                  {/* relative: above the title's stretched link, so the button stays its own target. */}
                  {/* An image (a poster) opens in the lightbox (§21), anything else as a link. */}
                  {action.type && isImageFile(action.href) ? (
                    <PosterLink
                      href={action.href}
                      hashId={k === 0 ? `plakat-${event.id}` : `plakat-${event.id}-${k + 1}`}
                      title={event.title}
                      alt={posterAlt(event)}
                      className={className}
                    >
                      {content}
                    </PosterLink>
                  ) : (
                    <a href={action.href} {...externalLinkAttrs(action.href)} className={className}>
                      {content}
                    </a>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {/* Mobile: no thumbnail, the poster is one of the attachments. Clicks pass through to the title's link. */}
      <span
        aria-hidden="true"
        className={clsx(
          "pointer-events-none relative hidden h-38 w-27 shrink-0 items-center justify-center overflow-hidden rounded-12 md:flex lg:h-46.5 lg:w-33 lg:rounded-14",
          past ? "bg-surface text-muted" : POSTER_TINTS[index % POSTER_TINTS.length],
          cancelled && "grayscale",
          /* Dark: posters (often white paper) get a margin of the tint around them. */
          event.poster && "dark:p-2",
        )}
      >
        {event.poster ? (
          <img src={event.poster.src} alt="" loading="lazy" className="size-full object-contain dark:rounded-4" />
        ) : (
          <PosterPlaceholder iconSize={32} className="h-12 w-16 lg:h-14 lg:w-20" />
        )}
      </span>
    </article>
  );
}

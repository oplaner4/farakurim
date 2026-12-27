"use client";

import { clsx } from "clsx";
import type { NewsEvent } from "@/content/types/news";
import { links } from "@/content/site";
import { formatEventDate, formatTimes } from "@/lib/shared/czech";
import { isRegistrationOpen, type PinnedCamp, registrationState } from "@/lib/camp/page";
import { currentNews, eventHref } from "@/lib/news/events";
import { eventProgress, isCancelled, progressLabel } from "@/lib/news/timing";
import { useNow, useToday } from "@/hooks/use-now";
import { CalendarIcon } from "@/components/ui/icons/contact-icons";
import { POSTER_TINTS } from "@/components/ui/PosterPlaceholder";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { MoreNewsSoon, NoNews } from "./NewsFillers";
import { PinnedCampCard } from "./PinnedCampCard";

/** Mobile shows the first 3 (the 4th is hidden); tablet and desktop show 4. */
const LIMIT = 4;

type Props = {
  events: NewsEvent[];
  /** The year's camp, pinned first while its registration is open (§29.7). */
  camp?: PinnedCamp;
  renderedAt: number;
};

/**
 * Aktuality on the homepage (design/DESIGN.md §4.4): the nearest events. On desktop the row always has four columns and
 * a dashed card fills the free ones; without any event a panel leads to the calendar and the archive.
 */
export function NewsSection({ events, camp, renderedAt }: Props) {
  const today = useToday(renderedAt);
  const now = useNow(renderedAt);
  const pinned = camp && isRegistrationOpen(registrationState(camp.registration, now)) ? camp : undefined;
  const visible = currentNews(events, today, LIMIT - (pinned ? 1 : 0));
  const count = visible.length + (pinned ? 1 : 0);

  return (
    <section
      aria-labelledby="aktuality"
      className="flex flex-col gap-4 pt-12 pb-2 md:gap-5 md:pt-14 lg:gap-6 lg:pt-20 lg:pb-0"
    >
      <SectionHeading
        id="aktuality"
        title="Aktuality"
        color="magenta"
        link={{ href: links.news, label: "Všechny aktuality", shortLabel: "Všechny" }}
      />
      {count === 0 ? (
        <NoNews />
      ) : (
        <ul className="flex flex-col gap-3 md:grid md:grid-cols-2 md:gap-4 lg:grid-cols-4 lg:gap-5">
          {pinned && <PinnedCampCard camp={pinned} now={now} />}
          {visible.map((item, index) => {
            const i = index + (pinned ? 1 : 0);
            // A series of meetings is listed by its first date.
            const date = formatEventDate(item.start, item.sessions ? undefined : item.end);
            const time = formatTimes(item);
            const chip = time ? `${date.label} · ${time}` : date.label;
            // Cancelled (§11.9): it keeps its place until its date, with "Zrušeno" and a grey struck date.
            const cancelled = isCancelled(item);
            // Running now: highlighted; a meeting later today or the next meeting of a series: only the pill.
            const progress = eventProgress(item, now);
            const ongoing = progress?.kind === "now";
            const dateStyle = cancelled
              ? "bg-raised text-muted"
              : ongoing
                ? "bg-magenta text-white"
                : "bg-raised text-magenta-ink";
            return (
              <li key={item.id} className="max-md:nth-[n+4]:hidden">
                {/* Mobile/tablet: horizontal card with a date block. Desktop: vertical card with a poster. */}
                <a
                  href={eventHref(item)}
                  className={clsx(
                    "group flex h-full gap-3.5 rounded-18 p-3.5 text-ink no-underline hover:text-ink md:gap-4 md:rounded-20 md:p-4",
                    "lg:flex-col lg:gap-3 lg:rounded-none lg:bg-transparent lg:p-0",
                    ongoing ? "bg-magenta-tint" : "bg-surface",
                  )}
                >
                  <span className="sr-only">{chip}: </span>
                  <span
                    aria-hidden="true"
                    className={clsx(
                      "flex h-18 shrink-0 basis-16 flex-col items-center justify-center rounded-12 px-0.5 text-center leading-display md:h-20 md:basis-18 md:rounded-14 lg:hidden",
                      dateStyle,
                    )}
                  >
                    <span
                      className={clsx(
                        "font-bold",
                        date.isRange ? "text-17 md:text-19" : "text-22 md:text-24",
                        cancelled && "line-through",
                      )}
                    >
                      {date.days}
                    </span>
                    <span className="text-12 md:text-13">{date.months}</span>
                  </span>
                  <span
                    aria-hidden="true"
                    className={clsx(
                      "relative hidden h-52.5 items-center justify-center overflow-hidden rounded-24 lg:flex",
                      POSTER_TINTS[i % POSTER_TINTS.length],
                      /* Dark: posters (often white paper) sit on a raised card instead of glaring. */
                      item.poster && "dark:bg-raised dark:p-2.5",
                      cancelled && "grayscale",
                    )}
                  >
                    {item.poster ? (
                      <img
                        src={item.poster.src}
                        alt=""
                        className="size-full object-cover dark:rounded-16"
                        loading="lazy"
                      />
                    ) : (
                      <>
                        <span className="absolute right-0 bottom-0 h-16 w-24 bg-current opacity-18 shard-br" />
                        <CalendarIcon size={44} />
                      </>
                    )}
                    <span
                      className={clsx(
                        "absolute top-3.5 left-3.5 rounded-12 px-3 py-1.5 text-14 font-bold",
                        dateStyle,
                        cancelled && "line-through",
                      )}
                    >
                      {chip}
                    </span>
                  </span>
                  <span className="flex min-w-0 flex-col items-start gap-1 lg:gap-3">
                    {cancelled ? (
                      <span className="rounded-full bg-ink px-2 py-0.5 text-12 font-bold text-bg lg:px-2.5 lg:text-13">
                        Zrušeno
                      </span>
                    ) : item.change?.status === "moved" ? (
                      <span className="rounded-full bg-orange-tint px-2 py-0.5 text-12 font-bold text-orange-ink-deep lg:px-2.5 lg:text-13">
                        Přesunuto
                      </span>
                    ) : (
                      progress && (
                        <span className="rounded-full bg-raised px-2 py-0.5 text-12 font-bold text-magenta-ink lg:bg-magenta-tint lg:px-2.5 lg:text-13">
                          {progressLabel(progress)}
                        </span>
                      )
                    )}
                    <h3 className="text-17 leading-card font-bold underline-offset-3 transition-colors group-hover:text-magenta-ink group-hover:underline md:text-18 lg:text-20">
                      {item.title}
                    </h3>
                    <span className="line-clamp-2 text-14 text-ink-2 md:text-15 lg:text-16">{item.text}</span>
                  </span>
                </a>
              </li>
            );
          })}
          {count < LIMIT && <MoreNewsSoon free={LIMIT - count} />}
        </ul>
      )}
    </section>
  );
}

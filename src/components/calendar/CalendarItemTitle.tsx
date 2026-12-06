import { clsx } from "clsx";
import type { AgendaItem } from "@/lib/calendar/agenda";
import { movedLabel } from "@/lib/calendar/google-calendar";

type Props = {
  item: Pick<AgendaItem, "title" | "cancelled" | "changed" | "moved" | "movedFrom" | "href">;
  /** The title's box (`line-clamp-2`, `font-bold`); the label and the link sit inside it. */
  className?: string;
  /** The "zrušeno" label's colour on a coloured badge. */
  labelClassName?: string;
  /** A badge links nothing: the whole day cell is a button. */
  linked?: boolean;
  /**
   * A moved item's pill: "přesunuto ze soboty 17. 10." (`full`), only "přesunuto" where space is short (`short`,
   * "Tento týden"), or none where the title needs all of it (`hidden`, a day cell's badge).
   */
  movedPill?: "full" | "short" | "hidden";
};

/**
 * A calendar item's title, linking its detail page. A cancelled one (design/DESIGN.md §11.9) is struck through after a
 * small "zrušeno" outside the link, which screen readers read as text. A changed service starts with an orange
 * "změna" pill, a moved one with "přesunuto z 9:30" (or "přesunuto ze soboty 17. 10.") in the same pill.
 */
export function CalendarItemTitle({
  item,
  className,
  labelClassName = "text-ink-2",
  linked = true,
  movedPill = "full",
}: Props) {
  const moved = item.moved && movedPill !== "hidden";
  const title = item.cancelled ? <span className="line-through">{item.title}</span> : item.title;
  return (
    <span title={item.title} className={className}>
      {(item.changed || moved) && (
        <>
          <span className="mr-1.5 rounded-full bg-orange-tint px-2 py-px text-12 font-bold whitespace-nowrap text-orange-ink-deep">
            {moved ? movedLabel(item.movedFrom, movedPill === "short") : "změna"}
          </span>
          {/* The pill does not wrap, so the title may start on the next line. */}
          <wbr />
        </>
      )}
      {item.cancelled && <span className={clsx("mr-1.5 text-12 font-normal", labelClassName)}>zrušeno</span>}
      {linked && item.href ? <a href={item.href}>{title}</a> : title}
    </span>
  );
}

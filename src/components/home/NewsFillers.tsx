import { clsx } from "clsx";
import { ArrowLink } from "@/components/ui/ArrowLink";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { CalendarIcon } from "@/components/ui/icons/contact-icons";
import { links } from "@/content/site";

const tile = "flex flex-none items-center justify-center bg-magenta-tint text-magenta-ink";

/**
 * Desktop only, with fewer than four events (design/DESIGN.md §4.4): a dashed card over the `free` columns. Over a
 * single one it is compact, centred and without the description.
 */
export function MoreNewsSoon({ free }: { free: number }) {
  const compact = free === 1;
  return (
    <li
      className={clsx(
        "hidden h-52.5 items-center rounded-24 border-2 border-dashed border-line lg:flex",
        compact ? "flex-col justify-center gap-2 p-5 text-center" : "gap-6 px-7 py-6",
        free === 2 && "col-span-2",
        free === 3 && "col-span-3",
      )}
    >
      <span aria-hidden="true" className={clsx(tile, compact ? "size-11 rounded-12" : "size-13 rounded-14")}>
        <CalendarIcon size={compact ? 22 : 26} />
      </span>
      <div className={clsx("flex min-w-0 flex-col", compact ? "items-center gap-2" : "flex-1 items-start gap-1")}>
        <strong className={compact ? "text-17 leading-card" : "text-18"}>Další akce připravujeme</strong>
        {!compact && (
          <span className="text-15 text-ink-2">Bohoslužby a pravidelná setkání najdete v kalendáři farnosti.</span>
        )}
        <ArrowLink href={links.calendar} tone="magenta">
          Kalendář farnosti
        </ArrowLink>
      </div>
    </li>
  );
}

/** Instead of the cards when no event is planned (§4.4): the section stays and leads to the calendar and the archive. */
export function NoNews() {
  return (
    <div className="flex flex-col gap-5 rounded-24 bg-surface p-5 md:p-7 lg:flex-row lg:items-center">
      <span aria-hidden="true" className={clsx(tile, "size-14 rounded-16")}>
        <CalendarIcon size={28} />
      </span>
      <div className="flex flex-1 flex-col gap-1">
        <strong className="text-20">Teď žádnou akci neplánujeme</strong>
        <span className="text-16 text-ink-2">
          Bohoslužby a pravidelná setkání najdete v kalendáři, starší zprávy v archivu.
        </span>
      </div>
      <div className="flex flex-col gap-2 md:flex-row">
        <ButtonLink href={links.calendar} variant="magenta" size="small">
          Kalendář farnosti
        </ButtonLink>
        <ButtonLink href={links.newsArchive} variant="outline-magenta" size="small">
          Archiv aktualit
        </ButtonLink>
      </div>
    </div>
  );
}

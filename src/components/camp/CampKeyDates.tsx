import { clsx } from "clsx";
import { ArrowLink } from "@/components/ui/ArrowLink";
import { CalendarIcon } from "@/components/ui/icons/contact-icons";
import { SectionHeading } from "@/components/ui/SectionHeading";
import type { CampPage } from "@/content/types/camp";
import { links } from "@/content/site";
import { campDay } from "@/lib/camp/page";

/** "Důležité termíny" (design/DESIGN.md §29.7, 6): the meeting, the departure and the return, 1 / 3 / 3 columns. */
export function CampKeyDates({ camp }: { camp: CampPage }) {
  const dates = [
    { label: "Setkání všech účastníků", ...camp.meeting, card: "bg-green-tint", ink: "text-green-ink" },
    { label: "Odjezd", date: camp.start, ...camp.departure, card: "bg-orange-tint", ink: "text-orange-ink-deep" },
    { label: "Návrat", date: camp.end, ...camp.arrival, card: "bg-blue-tint-alt", ink: "text-blue-ink" },
  ];
  return (
    <section aria-labelledby="terminy" className="flex flex-col gap-3.5">
      <SectionHeading id="terminy" title="Důležité termíny" color="green" small />
      <ul className="grid gap-2.5 md:grid-cols-3">
        {dates.map(({ label, date, time, note, card, ink }) => (
          <li key={label} className={clsx("flex flex-col gap-1.5 rounded-18 p-4", card)}>
            <span className={clsx("flex items-center gap-2 text-13 font-bold tracking-caps uppercase", ink)}>
              <CalendarIcon size={16} className="flex-none" />
              {label}
            </span>
            <strong className="text-18">
              {campDay(date)} · {time}
            </strong>
            <span className="text-15 text-ink-2">{note}</span>
          </li>
        ))}
      </ul>
      <ArrowLink href={links.calendar} size="small" className="self-start">
        Termíny najdete i v kalendáři farnosti
      </ArrowLink>
    </section>
  );
}

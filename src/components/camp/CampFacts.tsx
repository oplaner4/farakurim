import { cva } from "class-variance-authority";
import type { ReactNode } from "react";
import { SectionHeading } from "@/components/ui/SectionHeading";
import type { CampPage } from "@/content/types/camp";
import { campLength, campSpan } from "@/lib/camp/page";
import { formatCzk, plural } from "@/lib/shared/czech";
import { NEW_TAB, positionMapHref } from "@/lib/shared/links";

const tile = cva("flex flex-col gap-1 rounded-18 px-4 py-3.5", {
  variants: {
    tone: {
      "blue-alt": "bg-blue-tint-alt",
      blue: "bg-blue-tint",
      green: "bg-green-tint",
      orange: "bg-orange-tint",
      magenta: "bg-magenta-tint",
    },
  },
});

const term = cva("text-13 font-bold tracking-caps uppercase", {
  variants: {
    tone: {
      "blue-alt": "text-blue-ink",
      blue: "text-blue-ink",
      green: "text-green-ink",
      orange: "text-orange-ink-deep",
      magenta: "text-magenta-ink",
    },
  },
});

type Tone = "blue-alt" | "blue" | "green" | "orange" | "magenta";
type Fact = { tone: Tone; label: string; value: string; note?: ReactNode };

/** "Základní informace" (design/DESIGN.md §29.7, 3): six tinted tiles, 2 / 3 / 6 columns. */
export function CampFacts({ camp }: { camp: CampPage }) {
  const facts: Fact[] = [
    {
      tone: "blue-alt",
      label: "Termín",
      value: campSpan(camp.start, camp.end),
      note: campLength(camp.start, camp.end),
    },
    {
      tone: "green",
      label: "Místo",
      value: camp.place.name,
      note: camp.place.position && (
        <a href={positionMapHref(camp.place.position)} {...NEW_TAB}>
          Ukázat na mapě<span className="sr-only"> (otevře se v novém okně)</span>
        </a>
      ),
    },
    { tone: "orange", label: "Pro koho", value: "Děti do 15 let", note: "praktikanti 15–18 let" },
    { tone: "magenta", label: "Cena", value: formatCzk(camp.price), note: camp.priceIncludes },
    {
      tone: "blue",
      label: "Kapacita",
      value: `${camp.capacity} ${plural(camp.capacity, ["dítě", "děti", "dětí"])}`,
      note: "přihlášky do naplnění",
    },
    { tone: "green", label: "Doprava", value: camp.transport.summary, note: camp.transport.note },
  ];
  return (
    <section aria-labelledby="zaklad" className="flex flex-col gap-3.5">
      <SectionHeading id="zaklad" title="Základní informace" color="magenta" small />
      <dl className="grid grid-cols-2 gap-2.5 md:grid-cols-3 lg:grid-cols-6">
        {facts.map(({ tone, label, value, note }) => (
          <div key={label} className={tile({ tone })}>
            <dt className={term({ tone })}>{label}</dt>
            <dd className="flex min-w-0 flex-col gap-0.5 wrap-break-word">
              <strong className="text-17 leading-card md:text-18">{value}</strong>
              {note && <span className="text-14 text-ink-2">{note}</span>}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

import { clsx } from "clsx";
import type { ReactNode } from "react";
import { SectionHeading } from "@/components/ui/SectionHeading";
import type { CampPage } from "@/content/types/camp";
import { formatNumericDate, plural } from "@/lib/shared/czech";

const circles = ["bg-blue text-white", "bg-green text-on-green", "bg-orange text-on-orange", "bg-magenta text-white"];

/** "Jak se přihlásit" (design/DESIGN.md §29.7, 4): four numbered steps, 1 / 2 / 4 columns. */
export function CampSteps({ camp }: { camp: CampPage }) {
  const days = camp.confirmationDays;
  const steps: { title: string; text: ReactNode }[] = [
    { title: "Vyplňte přihlášku", text: "Online formulář na Google Forms. Jedno dítě = jedna přihláška." },
    {
      title: "Počkejte na potvrzení",
      text: `Do ${days} ${plural(days, ["dne", "dnů", "dnů"])} vám přijde e-mail s potvrzením a variabilním symbolem.`,
    },
    {
      title: "Zaplaťte",
      text: (
        <>
          Do <strong>{formatNumericDate(camp.payment.due)}</strong> převodem – údaje najdete níže.
        </>
      ),
    },
    {
      title: "Přineste dokumenty",
      text: "Posudek a kopii kartičky pojišťovny na setkání, bezinfekčnost v den odjezdu.",
    },
  ];
  return (
    <section aria-labelledby="jak-se-prihlasit" className="flex flex-col gap-3.5">
      <SectionHeading id="jak-se-prihlasit" title="Jak se přihlásit" color="blue" small />
      <ol className="grid gap-2.5 md:grid-cols-2 lg:grid-cols-4">
        {steps.map((step, i) => (
          <li key={step.title} className="flex items-start gap-3.5 rounded-18 bg-surface p-4">
            <span
              aria-hidden="true"
              className={clsx(
                "flex size-10 flex-none items-center justify-center rounded-full text-18 font-bold",
                circles[i],
              )}
            >
              {i + 1}
            </span>
            <div className="flex min-w-0 flex-col gap-1">
              <strong className="text-17">{step.title}</strong>
              <span className="text-15 text-ink-2">{step.text}</span>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

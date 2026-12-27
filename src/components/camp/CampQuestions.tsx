import { ButtonLink } from "@/components/ui/ButtonLink";
import { MailIcon } from "@/components/ui/icons/contact-icons";
import { links } from "@/content/site";

/** "Máte otázku?" (design/DESIGN.md §29.7, 9): to Kontakt and to the team, of the year Vedoucí shows now. */
export function CampQuestions({ teamYear }: { teamYear: number }) {
  return (
    <section
      aria-labelledby="otazka"
      className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3.5 rounded-24 bg-magenta-tint p-5 md:rounded-26 md:p-6 lg:rounded-28 lg:p-7"
    >
      <div className="flex flex-1 basis-70 flex-col gap-1">
        <h2 id="otazka" className="text-20 font-bold md:text-24 lg:text-28">
          Máte otázku?
        </h2>
        <p className="text-16 text-ink-2">Napište nebo zavolejte vedoucím – rádi poradíme.</p>
      </div>
      <div className="flex flex-wrap gap-2 max-md:w-full max-md:flex-col">
        <ButtonLink href={links.campContact} variant="magenta">
          <MailIcon size={18} />
          Zeptat se vedoucích
        </ButtonLink>
        <ButtonLink href={links.campTeam} variant="outline-magenta">
          Tým tábora {teamYear}
        </ButtonLink>
      </div>
    </section>
  );
}

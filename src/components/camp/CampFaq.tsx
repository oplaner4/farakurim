import { Disclosure } from "@/components/ui/Disclosure";
import { SectionHeading } from "@/components/ui/SectionHeading";
import type { CampPage } from "@/content/types/camp";

/** "Časté dotazy" (design/DESIGN.md §29.7, 8): the leaders' answers in collapsed rows. */
export function CampFaq({ faq }: Pick<CampPage, "faq">) {
  return (
    <section aria-labelledby="dotazy" className="flex flex-col gap-1.5">
      <SectionHeading id="dotazy" title="Časté dotazy" color="blue" small />
      <div className="border-b border-line">
        {faq.map(({ question, answer }) => (
          <Disclosure
            key={question}
            summary={question}
            large
            className="border-t border-line"
            summaryClassName="min-h-13"
          >
            <p className="pb-3.5 text-16 text-ink-2">{answer}</p>
          </Disclosure>
        ))}
      </div>
    </section>
  );
}

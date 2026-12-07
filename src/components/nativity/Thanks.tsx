import type { NativityExhibitor, NativityNovelty } from "@/content/types/nativity";
import { NativitySection } from "./NativitySection";

/**
 * "Děkujeme vystavovatelům" (design/DESIGN.md §30.2, after the exhibition): one line of thanks and a pill per name,
 * as written on the cards ("Bohumil Dušek z Prahy"), the novelty's author first.
 */
export function Thanks({ novelty, exhibitors = [] }: { novelty?: NativityNovelty; exhibitors?: NativityExhibitor[] }) {
  const names = [...(novelty ? [novelty.author] : []), ...exhibitors].map((p) =>
    p.place ? `${p.name} ${p.place}` : p.name,
  );
  return (
    <NativitySection id="dekujeme" title="Děkujeme vystavovatelům" color="orange">
      <p className="text-ink-2">
        Betlémy letos zapůjčili sběratelé, tvůrci, děti ze škol a rodiny z Kuřimi a okolí. Všem moc děkujeme!
      </p>
      {names.length > 0 && (
        <ul className="flex flex-wrap gap-2">
          {names.map((name) => (
            <li key={name} className="rounded-full border border-line bg-surface px-3.5 py-2 text-15">
              {name}
            </li>
          ))}
        </ul>
      )}
    </NativitySection>
  );
}

import type { NativitySeason } from "@/content/types/nativity";
import { exhibitorPhotoNumber } from "@/lib/nativity/lightbox";
import { ExhibitorCard } from "./ExhibitorCard";
import { NativitySection } from "./NativitySection";
import { Novelty } from "./Novelty";

/**
 * "Co uvidíte" (design/DESIGN.md §30.2): the year's novelty, the exhibitors who lent their nativity scenes (1 / 2 / 3
 * columns), then the small cards of what else is on show.
 */
export function WhatToSee({ season }: { season: NativitySeason }) {
  const { novelty, exhibitors, exhibitorsTotal, highlights } = season;
  return (
    <NativitySection id="co" title="Co uvidíte" color="orange">
      {novelty && <Novelty novelty={novelty} />}
      {exhibitors && (
        <div className="flex flex-col gap-3 pt-2">
          <h3 className="text-18 font-bold md:text-20 lg:text-24">Betlemáři, kteří nám zapůjčili betlémy</h3>
          <p className="text-ink-2">
            Děkujeme sběratelům a tvůrcům, kteří letos do Kuřimi přivezli
            {exhibitorsTotal ? (
              <>
                {" "}
                <strong>{exhibitorsTotal}</strong>.
              </>
            ) : (
              " své betlémy."
            )}
          </p>
          <ul className="grid items-start gap-3 md:grid-cols-2 lg:grid-cols-3">
            {exhibitors.map((e, i) => (
              <ExhibitorCard key={e.name} exhibitor={e} index={i} photoNumber={exhibitorPhotoNumber(season, e)} />
            ))}
          </ul>
        </div>
      )}
      <ul className="grid gap-2.5 md:grid-cols-3">
        {highlights.map((h) => (
          <li key={h.title} className="flex flex-col gap-1.5 rounded-18 bg-surface p-4.5">
            <strong className="text-18 leading-snug">{h.title}</strong>
            <span className="text-15 text-ink-2">
              {h.count && <strong>{h.count} </strong>}
              {h.text}
            </span>
          </li>
        ))}
      </ul>
    </NativitySection>
  );
}

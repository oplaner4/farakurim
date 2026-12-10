import { clsx } from "clsx";
import type { NativityContest, NativityContestCandidate } from "@/content/types/nativity";
import { CONTEST_PHOTOS, candidateAlt, photoNumber } from "@/lib/nativity/lightbox";
import { plural } from "@/lib/shared/czech";
import { AlbumPhotoTile } from "@/components/gallery/AlbumPhotoTile";
import { NativitySection } from "./NativitySection";
import { PhotoLink } from "./PhotoLink";

/** The podium's colours, 1st to 3rd. */
const podium = [
  { card: "bg-orange-tint", fill: "bg-orange text-on-orange" },
  { card: "bg-blue-tint", fill: "bg-blue text-white" },
  { card: "bg-green-tint", fill: "bg-green text-on-green" },
];

/**
 * "Soutěž o nej betlém" (design/DESIGN.md §30.2): before and during the exhibition how the vote works and the
 * candidates by their ballot number ("Soutěžní betlémy": five columns, on mobile a row of 168 px cards that scrolls
 * sideways to the screen edges); after it, the results with a podium of three. A photo opens the entries' lightbox
 * (`#soutez-N`, §21).
 */
export function Contest({ contest, after }: { contest: NativityContest; after: boolean }) {
  const { candidates } = contest;
  const tile = (c: NativityContestCandidate, iconSize: number, shardClassName: string, className?: string) => {
    const image = (
      <AlbumPhotoTile
        photo={c.photo}
        size="small"
        index={1}
        alt={c.photo ? "" : candidateAlt(c)}
        iconSize={iconSize}
        shardClassName={shardClassName}
        className={c.photo ? "motion-safe:group-hover:scale-103" : undefined}
      />
    );
    return c.photo ? (
      <PhotoLink
        photo={c.photo}
        n={photoNumber(candidates, candidates.find((x) => x.number === c.number) ?? c)}
        prefix={CONTEST_PHOTOS}
        label={candidateAlt(c)}
        className={className}
      >
        {image}
      </PhotoLink>
    ) : (
      <div className={className}>{image}</div>
    );
  };
  if (after) {
    const podiumCandidates = (contest.results ?? []).flatMap((r) => {
      const candidate = candidates.find((c) => c.number === r.number);
      return candidate ? [{ ...candidate, votes: r.votes }] : [];
    });
    return (
      <NativitySection id="soutez" title="Výsledky soutěže o nej betlém" color="blue">
        {contest.results ? (
          <>
            {contest.summary && <p className="text-ink-2">{contest.summary}</p>}
            <ol className="grid gap-3 md:grid-cols-3">
              {podiumCandidates.map((c, i) => (
                <li
                  key={c.number}
                  className={clsx("relative flex flex-col gap-2 overflow-hidden rounded-20 p-4.5", podium[i].card)}
                >
                  <span
                    aria-hidden="true"
                    className={clsx("absolute top-0 right-0 size-11 shard-tr", podium[i].fill)}
                  />
                  <div className="flex items-center gap-3">
                    <span
                      className={clsx(
                        "flex size-12 flex-none items-center justify-center rounded-full text-20 font-bold",
                        podium[i].fill,
                      )}
                    >
                      {i + 1}.<span className="sr-only"> místo</span>
                    </span>
                    <span className="flex flex-col leading-card">
                      <strong className="text-20">{c.className}</strong>
                      <span className="text-15 text-ink-2">{c.school}</span>
                    </span>
                  </div>
                  {tile(c, 28, "h-8 w-10", "aspect-4/3 overflow-hidden rounded-14")}
                  <span className="flex justify-between gap-2 text-15">
                    <span className="text-ink-2">Betlém č. {c.number}</span>
                    <strong>
                      {c.votes} {plural(c.votes, ["hlas", "hlasy", "hlasů"])}
                    </strong>
                  </span>
                </li>
              ))}
            </ol>
          </>
        ) : (
          <p className="text-ink-2">Výsledky soutěže zveřejníme brzy.</p>
        )}
      </NativitySection>
    );
  }
  return (
    <NativitySection id="soutez" title="Soutěž o nej betlém" color="blue">
      <div className="flex flex-col gap-2 rounded-24 bg-blue-tint p-5 md:rounded-26 md:p-6 lg:rounded-28 lg:p-7">
        <h3 className="text-22 leading-heading font-bold">Hlasujte pro nejhezčí betlém</h3>
        <p className="text-ink-2">
          Soutěží{" "}
          <strong>
            {candidates.length} {plural(candidates.length, ["betlém", "betlémy", "betlémů"])}
          </strong>
          , které vyrobily <strong>{contest.entrants}</strong> základních škol {contest.from}. Vítěze vybíráte vy –
          hlasovat můžete přímo na výstavě, každý betlém má své číslo. Výsledky zveřejníme po jejím skončení.
        </p>
      </div>
      <h3 className="mt-1 text-20 leading-heading font-bold">Soutěžní betlémy</h3>
      <ol className="-mx-4 flex snap-x snap-mandatory scroll-px-4 gap-2.5 overflow-x-auto px-4 pb-1.5 md:mx-0 md:grid md:grid-cols-5 md:items-start md:overflow-visible md:p-0 lg:gap-3">
        {candidates.map((c) => (
          <li
            key={c.number}
            className="relative flex w-42 flex-none snap-start flex-col overflow-hidden rounded-18 bg-surface md:w-auto md:min-w-0"
          >
            <div className="relative aspect-4/3 overflow-hidden">
              {tile(c, 24, "h-6 w-8", "block size-full")}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute top-2 left-2 flex h-10 min-w-10 items-center justify-center rounded-full bg-blue px-2.5 text-17 font-bold text-white"
              >
                č. {c.number}
              </span>
            </div>
            <div className="flex flex-col px-3 pt-2.5 pb-3 leading-card">
              <strong className="text-16">
                <span className="sr-only">Č. {c.number}: </span>
                {c.className}
              </strong>
              <span className="text-14 text-muted">{c.school}</span>
            </div>
          </li>
        ))}
      </ol>
    </NativitySection>
  );
}

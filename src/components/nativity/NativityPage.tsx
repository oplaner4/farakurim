"use client";

import { Fragment, type ReactNode } from "react";
import type { NativityAlbum, NativitySeason } from "@/content/types/nativity";
import {
  CONTEST_PHOTOS,
  EXHIBITOR_PHOTOS,
  candidateLabel,
  exhibitorPhotoSet,
  withPhoto,
} from "@/lib/nativity/lightbox";
import { currentSeason, type ExhibitionState } from "@/lib/nativity/season";
import { statusPanel } from "@/lib/nativity/status";
import { pragueDate } from "@/lib/shared/prague";
import { useNow } from "@/hooks/use-now";
import { PageLightbox } from "@/components/gallery/PageLightbox";
import { NativityStarIcon } from "@/components/ui/icons/nativity-icons";
import { PageHeading } from "@/components/ui/PageHeading";
import { Contest } from "./Contest";
import { OpeningHours } from "./OpeningHours";
import { PageAnchors } from "./PageAnchors";
import { Photos } from "./Photos";
import { Places } from "./Places";
import { Prayer } from "./Prayer";
import { SharedScene } from "./SharedScene";
import { StatusPanel } from "./StatusPanel";
import { Thanks } from "./Thanks";
import { Videos } from "./Videos";
import { Walk } from "./Walk";
import { WhatToSee } from "./WhatToSee";
import { WhyNativity } from "./WhyNativity";

type Block = "doba" | "kde" | "co" | "videa" | "soutez" | "figurka" | "putovani" | "modlitba" | "dekujeme" | "foto";

/** The blocks of each state in their order (design/DESIGN.md §30.1). */
const ORDER: Record<ExhibitionState, Block[]> = {
  before: ["figurka", "doba", "kde", "putovani", "co", "videa", "soutez", "modlitba", "foto"],
  during: ["doba", "kde", "co", "videa", "soutez", "figurka", "putovani", "modlitba", "foto"],
  after: ["soutez", "dekujeme", "foto", "videa", "modlitba"],
};

/** The blocks without an anchor pill: "Z minulých ročníků" before and during, the mass after the exhibition. */
const UNLISTED: Record<ExhibitionState, Block[]> = { before: ["foto"], during: ["foto"], after: ["modlitba"] };

const ANCHOR_LABELS: Record<Block, string> = {
  doba: "Otevírací doba",
  kde: "Kde",
  co: "Co uvidíte",
  videa: "Videa",
  soutez: "Soutěž",
  figurka: "Společný betlém",
  putovani: "Putování",
  modlitba: "Modlitba",
  dekujeme: "Poděkování",
  foto: "Fotografie",
};

/** After the exhibition the contest pill names its results. */
const AFTER_LABELS: Partial<Record<Block, string>> = { soutez: "Výsledky soutěže" };

type Props = {
  /** The seasons the page can show from the build day on, newest first. */
  seasons: NativitySeason[];
  albums: NativityAlbum[];
  oldSiteResults: { year: number; url: string }[];
  renderedAt: number;
};

/**
 * Betlémy (design/DESIGN.md §30): one template whose season, blocks and status follow the visitor's Prague time.
 * The prerendered HTML is the build time's; after load it switches without a rebuild (a new season on 1. 11., the
 * opening hours, "Právě otevřeno").
 */
export function NativityPage({ seasons, albums, oldSiteResults, renderedAt }: Props) {
  const now = useNow(renderedAt);
  const today = pragueDate(now);
  const season = currentSeason(seasons, today);
  const status = statusPanel(season, now);
  const { state } = status;
  const after = state === "after";
  const photosTitle = `Výstava betlémů ${season.year}`;
  const album = albums.find((a) => a.year === season.year);
  const contestPhotos = withPhoto(season.contest?.candidates ?? []);
  const exhibitorPhotos = exhibitorPhotoSet(season);

  // A block whose content is not known yet (the contest, the walk, the videos) is left out, pill included.
  const blocks: Record<Block, ReactNode> = {
    doba: <OpeningHours season={season} today={today} />,
    kde: <Places season={season} />,
    co: <WhatToSee season={season} />,
    videa: (season.report || season.videos) && <Videos report={season.report} videos={season.videos} />,
    soutez: season.contest && <Contest contest={season.contest} after={after} />,
    figurka: <SharedScene scene={season.sharedScene} />,
    putovani: season.walk && <Walk walk={season.walk} />,
    modlitba: <Prayer mass={season.intentionsMass} place={season.prayerPlace} after={after} today={today} />,
    dekujeme: (season.novelty || season.exhibitors) && (
      <Thanks novelty={season.novelty} exhibitors={season.exhibitors} />
    ),
    foto: (
      <Photos
        year={season.year}
        after={after}
        photos={season.photos}
        title={photosTitle}
        album={album}
        pastAlbums={albums.filter((a) => a.year < season.year)}
        oldSiteResults={oldSiteResults}
      />
    ),
  };
  const order = ORDER[state].filter((id) => blocks[id]);
  const anchors = order
    .filter((id) => !UNLISTED[state].includes(id))
    .map((id) => ({ id, label: (after && AFTER_LABELS[id]) || ANCHOR_LABELS[id] }));

  return (
    <>
      <PageHeading
        title="Betlémy v Kuřimi"
        color="orange"
        size="standard"
        crumb="Betlémy"
        eyebrow={`Advent a Vánoce ${season.year} · ${season.edition}. ročník`}
        eyebrowIcon={<NativityStarIcon size={14} />}
        intro="Výstava betlémů v kostele sv. Maří Magdalény a na faře, soutěž školních tříd, společný kuřimský betlém a betlémské putování městem."
      />
      <PageAnchors anchors={anchors} />
      <StatusPanel
        status={status}
        planUrl={season.planUrl}
        planImage={season.planImage}
        year={season.year}
        hasResults={!!season.contest?.results}
        photo={season.photo}
      />
      {order.map((id) => (
        <Fragment key={id}>{blocks[id]}</Fragment>
      ))}
      <WhyNativity year={Number(today.slice(0, 4))} />
      {after && season.photos && <PageLightbox name={photosTitle} href={album?.url} photos={season.photos} />}
      {contestPhotos.length > 0 && (
        <PageLightbox
          name={`Soutěžní betlémy ${season.year}`}
          photos={contestPhotos.map((c) => c.photo)}
          labels={contestPhotos.map(candidateLabel)}
          hint="Přejeďte prstem na další betlém"
          prefix={CONTEST_PHOTOS}
        />
      )}
      {exhibitorPhotos.length > 0 && (
        <PageLightbox
          name={`Betlémy vystavovatelů ${season.year}`}
          photos={exhibitorPhotos.map((e) => e.photo)}
          labels={exhibitorPhotos.map((e) => e.label)}
          hint="Přejeďte prstem na další betlém"
          prefix={EXHIBITOR_PHOTOS}
        />
      )}
    </>
  );
}

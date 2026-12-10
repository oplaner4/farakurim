import { clsx } from "clsx";
import type { NativityExhibitor } from "@/content/types/nativity";
import { EXHIBITOR_PHOTOS } from "@/lib/nativity/lightbox";
import { AlbumPhotoTile } from "@/components/gallery/AlbumPhotoTile";
import { Disclosure } from "@/components/ui/Disclosure";
import { PhotoLink } from "./PhotoLink";

/** The technique pills take the brand tints in turn, in the design's order. */
const TAGS = [
  "bg-blue-tint-alt text-blue-ink",
  "bg-orange-tint-alt text-orange-ink-deep",
  "bg-green-tint text-green-ink",
  "bg-magenta-tint-alt text-magenta-ink",
  "bg-blue-tint text-blue-ink",
  "bg-green-tint text-green-ink",
  "bg-orange-tint text-orange-ink-deep",
];

/** The photo's rendered width: a third of the content on desktop, half on tablet, the 88 px thumbnail on mobile. */
const SIZES = "(min-width: 75rem) 392px, (min-width: 48rem) 50vw, 88px";

/**
 * One card of "Betlemáři, kteří nám zapůjčili betlémy" (design/DESIGN.md §30.2). Tablet and desktop: the 4:3 photo,
 * the technique, name and place, the teaser and "Celý medailonek". Mobile: compact, an 88 px thumbnail beside the
 * name, the teaser (in bold) and the full text both inside "Celý medailonek". Without a full text there is no
 * expander, and the teaser shows on mobile too. The photo opens the exhibitors' lightbox (`#betlemar-N`, §21).
 */
export function ExhibitorCard({
  exhibitor,
  index,
  photoNumber,
}: {
  exhibitor: NativityExhibitor;
  index: number;
  /** The photo's place in the exhibitors' lightbox (1-based, after the novelty's). */
  photoNumber: number;
}) {
  const { name, place, tag, teaser, text, photo } = exhibitor;
  const alt = `Betlém: ${name}`;
  const tileBox = "size-22 flex-none overflow-hidden max-md:rounded-14 md:aspect-4/3 md:size-auto";
  const tile = (
    <AlbumPhotoTile
      photo={photo}
      size="small"
      sizes={SIZES}
      index={index}
      alt={photo ? "" : alt}
      iconSize={28}
      shardClassName="h-6 w-8 md:h-10 md:w-14"
      className={photo ? "motion-safe:group-hover:scale-103" : undefined}
    />
  );
  return (
    <li className="flex flex-col gap-2 rounded-20 bg-surface px-4 pt-3.5 pb-1.5 md:gap-0 md:overflow-hidden md:p-0">
      <div className="flex items-start gap-3.5 md:flex-col md:items-stretch md:gap-0">
        {photo ? (
          <PhotoLink photo={photo} n={photoNumber} prefix={EXHIBITOR_PHOTOS} label={alt} className={tileBox}>
            {tile}
          </PhotoLink>
        ) : (
          <div className={tileBox}>{tile}</div>
        )}
        <div className="flex min-w-0 flex-col gap-1 md:gap-2 md:px-4.5 md:pt-4">
          <div className="flex flex-col gap-1 md:gap-0">
            <h4 className="text-18 leading-card font-bold md:text-20">{name}</h4>
            {place && <span className="text-14 text-muted">{place}</span>}
          </div>
          <span
            className={clsx(
              "self-start rounded-full px-2.5 py-0.75 text-13 font-bold md:-order-1",
              TAGS[index % TAGS.length],
            )}
          >
            {tag}
          </span>
        </div>
      </div>
      <p
        className={clsx(
          "text-15 leading-relaxed text-ink-2 md:px-4.5 md:pt-2",
          text ? "max-md:hidden" : "max-md:pb-2 md:pb-3.5",
        )}
      >
        {teaser}
      </p>
      {text && (
        <Disclosure
          summary="Celý medailonek"
          className="mt-1 border-t border-line md:mx-4.5 md:mt-3 md:mb-3.5"
          summaryClassName="min-h-11 text-blue-ink"
        >
          <div className="flex flex-col gap-2 pb-1 text-15 leading-loose text-ink-2">
            <p className="md:hidden">
              <strong>{teaser}</strong>
            </p>
            {text.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
          </div>
        </Disclosure>
      )}
    </li>
  );
}

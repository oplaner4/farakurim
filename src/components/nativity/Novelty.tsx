import type { NativityNovelty } from "@/content/types/nativity";
import { EXHIBITOR_PHOTOS } from "@/lib/nativity/lightbox";
import { AlbumPhotoTile } from "@/components/gallery/AlbumPhotoTile";
import { NativityStarIcon } from "@/components/ui/icons/nativity-icons";
import { Disclosure } from "@/components/ui/Disclosure";
import { PhotoLink } from "./PhotoLink";

/**
 * "Novinka roku" (design/DESIGN.md §30.2): the year's featured nativity scene on the orange tint, its photo beside
 * the text on tablet and desktop (stacked below), and "O autorovi": a white box, on mobile a collapsed `<details>`.
 * The photo opens the exhibitors' lightbox at its first photo (`#betlemar-1`, §21).
 */
export function Novelty({ novelty }: { novelty: NativityNovelty }) {
  const { title, text, where, photo, author } = novelty;
  const tileBox =
    "relative aspect-4/3 min-w-0 grow basis-75 self-start overflow-hidden rounded-14 md:rounded-16 lg:basis-95 lg:rounded-18";
  const tile = (
    <AlbumPhotoTile
      photo={photo}
      size="large"
      index={2}
      alt=""
      iconSize={44}
      shardClassName="h-12 w-16"
      className={photo ? "motion-safe:group-hover:scale-103" : undefined}
    />
  );
  return (
    <div className="relative flex flex-wrap gap-x-7 gap-y-5 overflow-hidden rounded-24 bg-orange-tint p-5 md:rounded-26 md:p-6 lg:rounded-28 lg:p-7">
      <span aria-hidden="true" className="absolute top-0 right-0 size-16 bg-orange shard-tr" />
      {photo ? (
        <PhotoLink photo={photo} n={1} prefix={EXHIBITOR_PHOTOS} label={photo.alt} className={tileBox}>
          {tile}
        </PhotoLink>
      ) : (
        <div className={tileBox}>{tile}</div>
      )}
      <div className="relative flex min-w-0 grow basis-85 flex-col gap-3">
        <span className="flex items-center gap-1.5 self-start rounded-full bg-orange px-3 py-1 text-13 font-bold text-on-orange">
          <NativityStarIcon size={14} />
          Novinka roku · největší betlém výstavy
        </span>
        <h3 className="text-22 leading-snug font-bold md:text-24 lg:text-28">{title}</h3>
        <p className="text-ink-2">
          {text}
          {where && ` ${where}`}
        </p>
        <div className="flex flex-col gap-1.5 rounded-14 bg-raised px-4 py-3.5 max-md:hidden">
          <h4 className="text-15 font-bold text-orange-ink-deep">O autorovi</h4>
          <p className="text-15 leading-loose text-ink-2">{author.bio}</p>
        </div>
        <Disclosure
          summary="O autorovi"
          className="rounded-14 bg-raised px-4 md:hidden"
          summaryClassName="min-h-12 text-orange-ink-deep"
        >
          <p className="pb-3.5 text-15 leading-loose text-ink-2">{author.bio}</p>
        </Disclosure>
      </div>
    </div>
  );
}

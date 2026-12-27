import { clsx } from "clsx";
import { TentIcon } from "@/components/ui/icons/camp-icons";
import type { CampPhoto } from "@/content/types/camp";

/**
 * The wide photo of O táboru and of the year's page (design/DESIGN.md §29.2, 1 and §29.7, 2): 220 / 320 / 400 px tall,
 * a green shard top-left and an orange one bottom-right. With `fill` it is at least that tall on desktop and as tall as
 * the panel beside it. Without a photo a tent stands on the tint.
 */
export function CampHero({ hero, fill, className }: { hero?: CampPhoto; fill?: boolean; className?: string }) {
  return (
    <div
      className={clsx(
        "relative h-55 overflow-hidden rounded-24 md:h-80 md:rounded-26 lg:rounded-28",
        fill ? "lg:h-auto lg:min-h-100" : "lg:h-100",
        hero ? "bg-orange-tint" : "flex items-center justify-center bg-orange-tint-alt text-orange-ink",
        className,
      )}
    >
      {hero ? (
        <img
          src={hero.src}
          srcSet={`${hero.small} 800w, ${hero.src} 1600w`}
          sizes={fill ? "(min-width: 1200px) 700px, 100vw" : "(min-width: 1200px) 1200px, 100vw"}
          alt={hero.alt}
          fetchPriority="high"
          style={{ objectPosition: `50% ${hero.focusY ?? 50}%` }}
          className={clsx("size-full object-cover", fill && "lg:absolute lg:inset-0")}
        />
      ) : (
        <TentIcon size={56} strokeWidth={1.5} />
      )}
      <span aria-hidden="true" className="absolute top-0 left-0 h-15 w-22.5 bg-green shard-tl" />
      <span aria-hidden="true" className="absolute right-0 bottom-0 h-22.5 w-35 bg-orange shard-br" />
    </div>
  );
}

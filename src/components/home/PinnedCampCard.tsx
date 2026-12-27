import { TentIcon } from "@/components/ui/icons/camp-icons";
import { campPageTitle, type PinnedCamp, registrationState } from "@/lib/camp/page";

/**
 * The year's camp pinned first in Aktuality while its registration is open (design/DESIGN.md §29.7): an event's card
 * (`NewsSection`) with "Připnuto" instead of the date.
 */
export function PinnedCampCard({ camp, now }: { camp: PinnedCamp; now: number }) {
  const last = registrationState(camp.registration, now) === "last";
  return (
    <li>
      <a
        href={camp.href}
        className="group flex h-full gap-3.5 rounded-18 bg-surface p-3.5 text-ink no-underline hover:text-ink md:gap-4 md:rounded-20 md:p-4 lg:flex-col lg:gap-3 lg:rounded-none lg:bg-transparent lg:p-0"
      >
        <span className="sr-only">Připnuto: </span>
        <span
          aria-hidden="true"
          className="flex h-18 shrink-0 basis-16 flex-col items-center justify-center gap-1 rounded-12 bg-raised text-magenta-ink md:h-20 md:basis-18 md:rounded-14 lg:hidden"
        >
          <TentIcon size={26} />
          <span className="text-12 font-bold">Připnuto</span>
        </span>
        <span
          aria-hidden="true"
          className="relative hidden h-52.5 items-center justify-center overflow-hidden rounded-24 bg-magenta-tint-alt text-magenta-ink lg:flex"
        >
          {camp.photo ? (
            <img
              src={camp.photo.small}
              alt=""
              loading="lazy"
              style={{ objectPosition: `50% ${camp.photo.focusY ?? 50}%` }}
              className="size-full object-cover"
            />
          ) : (
            <TentIcon size={44} strokeWidth={1.5} />
          )}
          <span className="absolute top-3.5 left-3.5 rounded-12 bg-raised px-3 py-1.5 text-14 font-bold text-magenta-ink">
            Připnuto
          </span>
        </span>
        <span className="flex min-w-0 flex-col items-start gap-1 lg:gap-3">
          {last && (
            <span className="rounded-full bg-orange-tint px-2 py-0.5 text-12 font-bold text-orange-ink-deep lg:px-2.5 lg:text-13">
              Poslední volná místa
            </span>
          )}
          <h3 className="text-17 leading-card font-bold underline-offset-3 transition-colors group-hover:text-magenta-ink group-hover:underline md:text-18 lg:text-20">
            {campPageTitle(camp.year)} – přihlášky otevřeny
          </h3>
          <span className="line-clamp-2 text-14 text-ink-2 md:text-15 lg:text-16">{camp.text}</span>
        </span>
      </a>
    </li>
  );
}

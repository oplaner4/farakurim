import type { NativityIntentionsMass, NativityPrayerPlace } from "@/content/types/nativity";
import type { IsoDate } from "@/content/types/shared";
import { atClockTime, formatLongDate, onWeekday } from "@/lib/shared/czech";
import { AlbumPhotoTile } from "@/components/gallery/AlbumPhotoTile";
import { CandleIcon } from "@/components/ui/icons/nativity-icons";
import { NativitySection } from "./NativitySection";

type Props = { mass?: NativityIntentionsMass; place?: NativityPrayerPlace; after: boolean; today: IsoDate };

/**
 * "Místo pro modlitbu" (design/DESIGN.md §30.2): the candles and the box for intentions, and the mass for them,
 * beside a 16:9 photo of the place (on top on mobile) with the line written there; without the photo a candle icon.
 * After the exhibition only the mass, which "byla sloužena" once its day has passed, beside the candle. Until the
 * mass is known, its date "upřesníme".
 */
export function Prayer({ mass, place, after, today }: Props) {
  const when = mass && (
    <strong>{`${onWeekday(mass.date)} ${formatLongDate(mass.date)} ${atClockTime(mass.time)}`}</strong>
  );
  const invitation = (
    <p>
      Pod kůrem můžete zapálit svíčku na svůj úmysl a do krabičky vložit napsané poděkování nebo prosbu.{" "}
      {when ? <>Za tyto úmysly bude sloužena mše svatá {when}.</> : "Termín mše svaté za tyto úmysly upřesníme."}
    </p>
  );
  if (!after && place)
    return (
      <NativitySection id="modlitba" title="Místo pro modlitbu" color="orange">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-4 rounded-24 bg-surface p-5 md:p-6">
          <div className="aspect-16/9 min-w-0 grow basis-85 overflow-hidden rounded-16">
            <AlbumPhotoTile
              photo={place.photo}
              size="small"
              index={2}
              alt={place.photo.alt}
              iconSize={28}
              shardClassName="h-8 w-10"
            />
          </div>
          <div className="flex min-w-0 grow basis-80 flex-col gap-3">
            {invitation}
            {place.quote && (
              <p className="border-l-4 border-orange pl-3.5 font-bold text-orange-ink-deep">„{place.quote}“</p>
            )}
          </div>
        </div>
      </NativitySection>
    );
  return (
    <NativitySection id="modlitba" title="Místo pro modlitbu" color="orange">
      <div className="flex items-start gap-4 rounded-20 bg-surface p-4 md:p-5 lg:rounded-24 lg:p-6">
        <span
          aria-hidden="true"
          className="flex size-13 flex-none items-center justify-center rounded-14 bg-orange-tint text-orange-ink-deep"
        >
          <CandleIcon size={24} />
        </span>
        {!after ? (
          invitation
        ) : !mass ? (
          <p>Termín mše svaté za úmysly, které jste napsali na výstavě, upřesníme.</p>
        ) : mass.date >= today ? (
          <p>Mše svatá za úmysly, které jste napsali na výstavě, bude {when} v kostele v Kuřimi.</p>
        ) : (
          <p>Mše svatá za úmysly, které jste napsali na výstavě, byla sloužena {when} v kostele v Kuřimi.</p>
        )}
      </div>
    </NativitySection>
  );
}

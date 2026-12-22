import type { Metadata } from "next";
import { SiteHeader } from "@/components/layout/SiteHeader";
import type { ChurchSchedule } from "@/components/services/ChurchCard";
import { InfoCards } from "@/components/services/InfoCards";
import { IntentionsCard } from "@/components/services/IntentionsCard";
import { RegularServices } from "@/components/services/RegularServices";
import { CurrentSheet } from "@/components/services/CurrentSheet";
import { ServiceSheetPanel } from "@/components/services/ServiceSheetPanel";
import { WeekSchedule } from "@/components/services/WeekSchedule";
import { PageHeading } from "@/components/ui/PageHeading";
import { intentions, regularServices, sacraments } from "@/content/loaders/masses";
import { places } from "@/content/masses";
import { events } from "@/content/loaders/news";
import { serviceSheets } from "@/server/service-sheets";
import { links } from "@/content/site";
import type { PlaceId, ServiceSheet } from "@/content/types/services";
import { BUILD_TIME } from "@/lib/shared/build-time";
import { venueMapHref } from "@/lib/shared/links";
import { venues } from "@/content/loaders/venues";
import { weeklySchedule } from "@/lib/services/masses";
import { eventHref } from "@/lib/news/events";
import { isOneWeek, markChanges, markMoves } from "@/lib/services/service-sheet";

export const metadata: Metadata = {
  title: "Pořad bohoslužeb",
  alternates: { canonical: links.services },
  description:
    "Pravidelné bohoslužby v Kuřimi, Moravských Knínicích a Jinačovicích, aktuální ohlášky, intence, svátost smíření a křty.",
};

// The schedule is grouped at build time; the client only filters it.
const churches: ChurchSchedule[] = (Object.keys(places) as PlaceId[]).map((id) => {
  const { name, church, color, venue, byAgreement } = places[id];
  return {
    id,
    place: name,
    church,
    color,
    mapHref: venueMapHref(venues[venue]),
    byAgreement,
    days: weeklySchedule(regularServices, id),
  };
});

// The days tagged "změna" where they differ from the regular schedule, a moved mass with its regular time, with place
// names instead of IDs.
const shownDays = (sheet: ServiceSheet) =>
  markMoves(markChanges(sheet.days, regularServices), regularServices).map((day) => ({
    ...day,
    rows: day.rows.map((row) => ({ ...row, place: places[row.place as PlaceId]?.name ?? row.place })),
  }));

const newsHref = (id: string) => {
  const event = events.find((e) => e.id === id);
  return event && eventHref(event);
};

/** Pořad bohoslužeb (design/DESIGN.md §14). */
export default function ServicesPage() {
  return (
    <>
      <SiteHeader currentHref={links.services} />
      <main
        id="obsah"
        className="container-page flex flex-col gap-7 pt-5 pb-12 md:gap-9 md:pt-7 md:pb-14 lg:gap-12 lg:pt-9 lg:pb-20"
      >
        <PageHeading title="Pořad bohoslužeb" color="blue" size="standard" />
        <CurrentSheet
          renderedAt={BUILD_TIME}
          items={serviceSheets.map((sheet) => ({
            validFrom: sheet.validFrom,
            node: (
              <>
                <ServiceSheetPanel sheet={sheet} newsHref={newsHref} />
                <WeekSchedule days={shownDays(sheet)} oneWeek={isOneWeek(sheet)} renderedAt={BUILD_TIME} />
              </>
            ),
          }))}
        />
        <RegularServices churches={churches} renderedAt={BUILD_TIME} />
        <IntentionsCard text={intentions} />
        <InfoCards confession={sacraments.confession} baptism={sacraments.baptism} />
      </main>
    </>
  );
}

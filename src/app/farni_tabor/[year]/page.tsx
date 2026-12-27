import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CampDocuments } from "@/components/camp/CampDocuments";
import { CampFacts } from "@/components/camp/CampFacts";
import { CampFaq } from "@/components/camp/CampFaq";
import { CampHero } from "@/components/camp/CampHero";
import { CampKeyDates } from "@/components/camp/CampKeyDates";
import { CampPacking } from "@/components/camp/CampPacking";
import { CampPageHeading } from "@/components/camp/CampPageHeading";
import { CampPayment } from "@/components/camp/CampPayment";
import { CampQuestions } from "@/components/camp/CampQuestions";
import { CampSteps } from "@/components/camp/CampSteps";
import { RegistrationPanel } from "@/components/camp/RegistrationPanel";
import { PageShell } from "@/components/layout/PageShell";
import { campPage, campTeam, nextCamp } from "@/content/loaders/camp";
import { campLead, campPageTitle } from "@/lib/camp/page";
import { BUILD_TIME } from "@/lib/shared/build-time";

// One page, the next camp's. While camp.json has no content for it (`next.page`), it is the 404 page: a static export
// refuses a route without any params.
export const dynamicParams = false;

export function generateStaticParams() {
  return [{ year: String(nextCamp.year) }];
}

export function generateMetadata(): Metadata {
  if (!campPage) notFound();
  return {
    title: campPageTitle(campPage.year),
    alternates: { canonical: campPage.href },
    description: `Farní tábor ${campPage.year} (${campLead(campPage)}): přihláška, platba, dokumenty, termíny a co s sebou.`,
  };
}

/** The year's camp (design/DESIGN.md §29.7): everything the parents need in one place. */
export default function CampYearPage() {
  if (!campPage) notFound();
  return (
    <PageShell currentHref={campPage.href}>
      <CampPageHeading
        page={campPageTitle(campPage.year)}
        intro={`${campLead(campPage)}. Všechno pro rodiče na jednom místě.`}
      />
      <noscript>
        <style>{"[data-js-only]{display:none}"}</style>
      </noscript>
      <div className="grid gap-5 md:gap-6 lg:grid-cols-12">
        <CampHero hero={campPage.photo} fill className="lg:col-span-7" />
        <RegistrationPanel
          registration={campPage.registration}
          capacity={campPage.capacity}
          renderedAt={BUILD_TIME}
          className="lg:col-span-5"
        />
      </div>
      <CampFacts camp={campPage} />
      <CampSteps camp={campPage} />
      <div className="grid grid-cols-1 items-start gap-5 md:gap-6 lg:grid-cols-2">
        <CampPayment camp={campPage} />
        <CampDocuments documents={campPage.documents} />
      </div>
      <CampKeyDates camp={campPage} />
      <CampPacking packing={campPage.packing} />
      {campPage.faq.length > 0 && <CampFaq faq={campPage.faq} />}
      <CampQuestions teamYear={campTeam.year} />
    </PageShell>
  );
}

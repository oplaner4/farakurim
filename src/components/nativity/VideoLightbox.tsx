"use client";

import { type RefObject, useRef } from "react";
import { type GenericSlide, type InstagramSlide, type Slide, useLightboxState } from "yet-another-react-lightbox";
import type { NativityVideo } from "@/content/types/nativity";
import { reelEmbedUrl } from "@/lib/nativity/videos";
import { NEW_TAB } from "@/lib/shared/links";
import { ArrowLeftIcon, ArrowRightIcon, ExternalLinkIcon } from "@/components/ui/icons/navigation-icons";
import {
  LightboxControls,
  LightboxShell,
  LightboxStepButton,
  LightboxTopBar,
  lightboxButton,
} from "@/components/ui/Lightbox";

declare module "yet-another-react-lightbox" {
  /** An Instagram reel, played in Instagram's own embed. */
  type InstagramSlide = GenericSlide & { type: "instagram"; title: string; url: string };

  // The library's slide types are an interface to merge into (its documented way to add a slide type).
  // eslint-disable-next-line @typescript-eslint/consistent-type-definitions
  interface SlideTypes {
    instagram: InstagramSlide;
  }
}

const isInstagram = (slide: Slide): slide is InstagramSlide => slide.type === "instagram";

type Props = {
  videos: NativityVideo[];
  /** The video to show, 0-based. */
  index: number;
  onView: (index: number) => void;
  onClose: () => void;
};

/**
 * The video lightbox (design/DESIGN.md §30.2, the §21 lightbox): Instagram's embed of the current reel, loaded only
 * now and only for the slide on screen, with "Video n / N" and the title, prev/next beside it (in the bottom bar on
 * mobile; also by swipe beside the embed and the arrow keys) and "Otevřít na Instagramu". One video has no
 * prev/next.
 */
export function VideoLightbox({ videos, index, onView, onClose }: Props) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const slides = videos.map((v) => ({ type: "instagram" as const, title: v.title, url: v.url }));
  return (
    <LightboxShell
      variant="video"
      label="Betlémy ve videu"
      closeRef={closeRef}
      slides={slides}
      index={index}
      carousel={{ finite: videos.length === 1 }}
      close={onClose}
      onView={onView}
      render={{
        slide: ({ slide, offset }) =>
          isInstagram(slide) && offset === 0 ? (
            <iframe
              src={reelEmbedUrl(slide.url)}
              title={`Přehrávač Instagramu: ${slide.title}`}
              allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
              allowFullScreen
              className="pointer-events-auto h-full w-85 max-w-full rounded-12 border-0 bg-white md:w-100 lg:w-95"
            />
          ) : null,
        controls: () => <VideoControls videos={videos} closeRef={closeRef} />,
      }}
    />
  );
}

function VideoControls({
  videos,
  closeRef,
}: {
  videos: NativityVideo[];
  closeRef: RefObject<HTMLButtonElement | null>;
}) {
  const { currentIndex } = useLightboxState();
  const video = videos[currentIndex];
  const single = videos.length === 1;

  const prevButton = (placement: string) => (
    <LightboxStepButton direction="prev" size="close" label="Předchozí video" placement={placement} />
  );
  const nextButton = (placement: string) => (
    <LightboxStepButton direction="next" size="close" label="Další video" placement={placement} />
  );

  return (
    <LightboxControls>
      <LightboxTopBar
        heading={`Video ${currentIndex + 1} / ${videos.length}`}
        live
        title={video.title}
        closeRef={closeRef}
      />

      {/* Tablet and desktop: the arrows right beside the embed (a spacer as wide as it between them). */}
      <div className="flex flex-1 items-center justify-center gap-6 max-md:hidden lg:gap-8">
        {!single && (
          <>
            {prevButton("")}
            <span aria-hidden="true" className="w-100 lg:w-95" />
            {nextButton("")}
          </>
        )}
      </div>

      <div className="flex flex-col items-center gap-2.5 px-4 pt-3 pb-7 max-md:mt-auto md:pb-6">
        <div className="flex items-center gap-2.5">
          {!single && prevButton("md:hidden")}
          <a href={video.url} {...NEW_TAB} className={lightboxButton({ tone: "light", size: "pill" })}>
            Otevřít na Instagramu
            <ExternalLinkIcon size={18} />
            <span className="sr-only"> (nové okno)</span>
          </a>
          {!single && nextButton("md:hidden")}
        </div>
        {!single && (
          <p className="text-13 text-lightbox-hint">
            <span className="md:hidden">Přejeďte prstem na další video</span>
            <span className="inline-flex items-center gap-1 max-md:hidden">
              Šipky <ArrowLeftIcon size={13} /> <ArrowRightIcon size={13} /> přepínají videa, Esc zavře
            </span>
          </p>
        )}
      </div>
    </LightboxControls>
  );
}

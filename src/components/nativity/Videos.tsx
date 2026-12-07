"use client";

import dynamic from "next/dynamic";
import type { NativityVideo } from "@/content/types/nativity";
import { videoFromHash, videoHash } from "@/lib/shared/lightbox";
import { NEW_TAB } from "@/lib/shared/links";
import { clearHash, openHash, replaceHash } from "@/lib/shared/location-hash";
import { useLocationHash } from "@/hooks/use-location-hash";
import { ArrowLink } from "@/components/ui/ArrowLink";
import { ExternalLinkIcon } from "@/components/ui/icons/navigation-icons";
import { PlayIcon } from "@/components/ui/icons/media-icons";
import { InfoIcon } from "@/components/ui/icons/status-icons";
import { NativitySection } from "./NativitySection";

// The lightbox library loads with the first video hovered, focused or opened.
const loadVideoLightbox = () => import("./VideoLightbox");
const VideoLightbox = dynamic(() => loadVideoLightbox().then((m) => m.VideoLightbox), { ssr: false });

/**
 * "Betlémy ve videu" (design/DESIGN.md §30.2): Instagram reels behind our own posters. Nothing loads from Instagram
 * until a poster opens the video lightbox at `#video-N`; without JS (or with a modified click) the poster opens the
 * reel on Instagram. Desktop: three 280 px columns; tablet: three columns; mobile: a row of 200 px cards that scrolls
 * sideways to the screen edges, with its scrollbar showing that it does.
 */
export function Videos({ videos }: { videos: NativityVideo[] }) {
  const open = videoFromHash(useLocationHash(), videos.length);
  return (
    <NativitySection id="videa" title="Betlémy ve videu" color="orange">
      <p className="text-ink-2">Krátká videa o betlémech a výstavě.</p>
      <ul className="-mx-4 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 pb-1.5 md:mx-0 md:grid md:grid-cols-3 md:gap-4 md:overflow-visible md:p-0 lg:w-fit lg:gap-6">
        {videos.map((video, i) => (
          <li key={video.url} className="relative w-50 flex-none snap-start md:w-auto lg:w-70">
            <a
              href={video.url}
              {...NEW_TAB}
              aria-label={`Přehrát video: ${video.title} (otevře přehrávač Instagramu)`}
              className="group relative flex aspect-9/16 items-center justify-center overflow-hidden rounded-18 bg-blue-tint-alt"
              onPointerEnter={loadVideoLightbox}
              onFocus={loadVideoLightbox}
              onClick={openHash(videoHash(i + 1))}
            >
              {video.poster && (
                <img
                  src={video.poster}
                  alt=""
                  loading="lazy"
                  decoding="async"
                  className="absolute inset-0 size-full object-cover motion-safe:transition-transform motion-safe:duration-300 motion-safe:ease-out motion-safe:group-hover:scale-103"
                />
              )}
              <span
                aria-hidden="true"
                className="relative flex size-14 items-center justify-center rounded-full bg-orange text-on-orange shadow-play md:size-17"
              >
                <PlayIcon size={28} />
              </span>
              <span
                aria-hidden="true"
                className="absolute bottom-2.5 left-2.5 rounded-full bg-raised px-2.25 py-0.75 text-12 font-bold text-ink"
              >
                Reel · Instagram
              </span>
            </a>
            <div className="flex flex-col px-0.5 pt-2">
              <h3 className="text-16 leading-card font-bold md:text-17">{video.title}</h3>
              <ArrowLink href={video.url} icon={ExternalLinkIcon} size="small" className="self-start">
                Otevřít na Instagramu
              </ArrowLink>
            </div>
          </li>
        ))}
      </ul>
      <p className="flex items-start gap-2 text-14 leading-normal text-muted">
        <InfoIcon size={18} className="mt-0.5 flex-none" />
        Video se načte z Instagramu až po klepnutí na přehrát. Instagram pak může ukládat cookies.
      </p>
      {open !== null && (
        <VideoLightbox videos={videos} index={open} onView={(i) => replaceHash(videoHash(i + 1))} onClose={clearHash} />
      )}
    </NativitySection>
  );
}

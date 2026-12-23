"use client";

import { cva, type VariantProps } from "class-variance-authority";
import { useState } from "react";
import type { YoutubeVideo } from "@/content/types/shared";
import { formatDuration, youtubeEmbedUrl, youtubeWatchUrl } from "@/lib/shared/youtube";
import { isModifiedClick, NEW_TAB } from "@/lib/shared/links";
import { PlayIcon } from "@/components/ui/icons/media-icons";

const playButton = cva("relative flex items-center justify-center rounded-full bg-scrim-strong text-white", {
  variants: {
    size: {
      default: "size-15",
      /* For a wide card: 68px from the tablet up, 56px on mobile. */
      large: "size-14 md:size-17",
    },
  },
  defaultVariants: { size: "default" },
});

type Props = {
  video: YoutubeVideo;
  playButtonSize?: VariantProps<typeof playButton>["size"];
};

/**
 * A YouTube video (design/DESIGN.md §27, 5): the uploaded thumbnail with a play button and the length. A click swaps
 * it for the youtube-nocookie.com player, so nothing loads from YouTube before; without JS (or with a modified click)
 * it opens the video on YouTube. The title under it is the page's.
 */
export function YoutubePlayer({ video, playButtonSize }: Props) {
  const [playing, setPlaying] = useState(false);
  const length = formatDuration(video.seconds);
  return playing ? (
    <iframe
      src={youtubeEmbedUrl(video.youtubeId)}
      title={video.title}
      allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
      allowFullScreen
      className="aspect-video w-full rounded-16 border-0 bg-blue-tint-alt"
    />
  ) : (
    <a
      href={youtubeWatchUrl(video.youtubeId)}
      {...NEW_TAB}
      aria-label={`Přehrát video ${video.title} (${length})`}
      className="group relative flex aspect-video items-center justify-center overflow-hidden rounded-16 bg-blue-tint-alt"
      onClick={(e) => {
        if (isModifiedClick(e)) return;
        e.preventDefault();
        setPlaying(true);
      }}
    >
      <img
        src={video.thumbnail}
        alt=""
        loading="lazy"
        decoding="async"
        className="absolute inset-0 size-full object-cover motion-safe:transition-transform motion-safe:duration-300 motion-safe:ease-out motion-safe:group-hover:scale-103"
      />
      <span aria-hidden="true" className={playButton({ size: playButtonSize })}>
        <PlayIcon size={28} />
      </span>
      <span
        aria-hidden="true"
        className="absolute right-2.5 bottom-2.5 rounded-6 bg-scrim-strong px-2 py-0.5 text-13 font-bold text-white"
      >
        {length}
      </span>
    </a>
  );
}

"use client";

import { clsx } from "clsx";
import type { ReactNode } from "react";
import type { AlbumPhoto } from "@/content/types/gallery";
import { loadPageLightbox, openPagePhoto } from "@/components/gallery/PageLightbox";

type Props = {
  photo: AlbumPhoto;
  /** The photo's place in its lightbox (1-based). */
  n: number;
  /** The lightbox's hash prefix: "soutez", "betlemar". */
  prefix: string;
  /** What the photo shows: the link's name, "… – zobrazit zvětšenou". */
  label: string;
  className?: string;
  children: ReactNode;
};

/**
 * A photo of Betlémy that opens one of the page's lightboxes (design/DESIGN.md §21) at `#<prefix>-N`. Without JS, or
 * with a modified click, it opens the large file.
 */
export function PhotoLink({ photo, n, prefix, label, className, children }: Props) {
  return (
    <a
      href={photo.large}
      aria-label={`${label} – zobrazit zvětšenou`}
      className={clsx("group block", className)}
      onPointerEnter={loadPageLightbox}
      onFocus={loadPageLightbox}
      onClick={openPagePhoto(n, prefix)}
    >
      {children}
    </a>
  );
}

import type { VariantProps } from "class-variance-authority";
import type { ReactNode } from "react";
import { ButtonLink, buttonLink } from "@/components/ui/ButtonLink";
import { FileIcon } from "@/components/ui/icons/media-icons";
import { PosterLink } from "@/components/ui/PosterLink";

type Props = {
  /** The plan's PDF. */
  url: string;
  /** The plan as an image: opened in the lightbox, with the PDF to download. */
  image?: string;
  year: number;
  /** URL hash of the open lightbox, unique on the page. */
  hashId: string;
  variant: VariantProps<typeof buttonLink>["variant"];
  /** The button's text, without "(PDF)". */
  children: ReactNode;
};

/**
 * A button to the exhibition's plan: with an image of it, the image opens in the lightbox and "Stáhnout (PDF)" under it
 * downloads the PDF; without one, the button opens the PDF.
 */
export function PlanButton({ url, image, year, hashId, variant, children }: Props) {
  if (!image)
    return (
      <ButtonLink href={url} variant={variant} size="small">
        <FileIcon size={18} />
        {children} (PDF)
      </ButtonLink>
    );
  return (
    <PosterLink
      href={image}
      download={url}
      hashId={hashId}
      heading="Orientační plánek"
      title={`Výstava betlémů ${year}`}
      alt="Orientační plánek výstavy betlémů: kostel sv. Maří Magdaleny a fara s farním dvorkem"
      className={buttonLink({ variant, size: "small" })}
    >
      <FileIcon size={18} />
      {children}
    </PosterLink>
  );
}

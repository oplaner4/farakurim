import "server-only";
import type { Metadata } from "next";
import { parish } from "@/content/loaders/parish";

/**
 * The card of a shared link (Facebook, WhatsApp, e-mail) on every page: the church photo of the carousel's slide 6,
 * cropped to 1200 × 630. The card's title and text fall back to the page's <title> and description. Event pages
 * spread it and show their poster instead (Next.js replaces `openGraph` as a whole).
 */
export const siteOpenGraph = {
  type: "website",
  siteName: parish.name,
  locale: "cs_CZ",
  images: [
    {
      url: "/assets/img/sdileni.jpg",
      width: 1200,
      height: 630,
      alt: "Kostel sv. Maří Magdalény v Kuřimi s věží a hodinami nad korunami stromů",
    },
  ],
} satisfies NonNullable<Metadata["openGraph"]>;

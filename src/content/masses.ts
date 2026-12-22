import type { ParishChapel, ParishChurch } from "@/content/types/contacts";
import type { Place, PlaceId } from "@/content/types/services";
import type { VenueId } from "@/content/types/venues";
import { venues } from "@/content/loaders/venues";

// The parish's churches and chapels: the places the services name by id. The regular weekly schedule is data
// (`content/masses.json`, read by `content/loaders/masses.ts`).

/** In display order (design/DESIGN.md §14.3). */
export const places: Record<PlaceId, Place> = {
  kurim: {
    name: "Kuřim",
    church: "Chrám Páně sv. Maří Magdaleny",
    churchShort: "kostel sv. Maří Magdalény",
    color: "blue",
    locative: "v Kuřimi",
    venue: "kurim-kostel",
  },
  "moravske-kninice": {
    name: "Moravské Knínice",
    church: "Chrám Páně sv. Markéty",
    churchShort: "kostel sv. Markéty",
    color: "green",
    locative: "v Moravských Knínicích",
    venue: "moravske-kninice-kostel",
  },
  jinacovice: {
    name: "Jinačovice",
    locative: "v Jinačovicích",
    color: "orange",
    venue: "jinacovice-kaple",
    byAgreement: true,
  },
};

/** The other chapels of the villages with a church, listed under it on Kontakty. */
const otherChapels: Partial<Record<PlaceId, VenueId[]>> = {
  kurim: ["kurim-kaple-panny-marie-bolestne", "kurim-kaple-jana-nepomuckeho"],
  "moravske-kninice": ["moravske-kninice-kaple-cyrila-a-metodeje", "moravske-kninice-kaple-jana-nepomuckeho"],
};

/** A chapel of `otherChapels`, linked to its page in the diocese catalogue. */
const chapel = (id: VenueId): ParishChapel => ({ name: venues[id].name, href: venues[id].catalogueHref ?? "" });

/** The churches of `places` plus the chapels, one per village of the parish, in display order. */
export const parishChurches: ParishChurch[] = [
  ...(["kurim", "moravske-kninice"] as const).map((id) => {
    const { name, church = "", color, venue } = places[id];
    return { village: name, building: church, color, venue, chapels: otherChapels[id]?.map(chapel) };
  }),
  {
    village: "Jinačovice",
    building: "Kaple sv. Máří Magdaleny",
    note: "bohoslužby dle domluvy",
    color: "orange",
    venue: "jinacovice-kaple",
  },
  {
    village: "Česká",
    building: "Kaple Panny Marie Růžencové",
    color: "magenta",
    venue: "ceska-kaple",
  },
];

import * as z from "zod";
import { refuseRepeats } from "@/lib/shared/schema";

// The rules of Odkazy, in one place: src/content/loaders/web-links.ts checks src/content/web-links.json with them
// when the site loads it. A group may take its links from a list of parish.json instead (`{ "from": "villages" }`: the
// parish's villages, also in the footer); whether a link is listed twice across those is the loader's test.

const text = z.string().trim().min(1);

const webLinkSchema = z.strictObject({ name: text, description: text, href: z.url({ protocol: /^https$/ }) });

const linkGroupSchema = z.strictObject({
  id: text,
  title: text,
  color: z.enum(["blue", "magenta", "green", "orange"]),
  links: z.union([
    z
      .array(webLinkSchema)
      .min(1)
      .superRefine((links, ctx) => refuseRepeats(links, (l) => l.href, [], ctx)),
    z.strictObject({ from: z.literal("villages") }),
  ]),
});

export const webLinksFileSchema = z
  .strictObject({ groups: z.array(linkGroupSchema) })
  .superRefine(({ groups }, ctx) => refuseRepeats(groups, (g) => g.id, ["groups"], ctx));

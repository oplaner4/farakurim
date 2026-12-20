import * as z from "zod";
import type { PastProject, SupportPage } from "@/content/types/support";
import { refuseRepeats } from "@/lib/shared/schema";

// The rules of Finanční podpora and Starší projekty, in one place: the loaders in src/content/loaders/ check
// src/content/support.json and support-archive.json with them when the site loads them. Amounts are whole Kč.

const text = z.string().trim().min(1);
const amount = z.int().nonnegative();
const placeSchema = z.strictObject({ name: text, color: z.enum(["blue", "green", "orange"]) });
/** "5555": the payment reference, also in the QR Platba. */
const variableSymbolSchema = z.string().regex(/^\d{1,10}$/, "must be 1 to 10 digits");

const projectSchema = z.strictObject({
  id: text,
  title: text,
  place: placeSchema,
  description: text,
  variableSymbol: variableSymbolSchema,
  budget: z.int().positive(),
  grants: amount,
  gifts: amount,
  workDone: amount.optional(),
});

const supportPageSchema = z
  .strictObject({
    year: z.int(),
    asOf: z.iso.date(),
    projects: z.array(projectSchema).superRefine((projects, ctx) => refuseRepeats(projects, (p) => p.id, [], ctx)),
    regularGifts: z.strictObject({ variableSymbol: variableSymbolSchema, received: amount }),
    puls: z
      .array(
        z.strictObject({
          year: z.int(),
          assessed: amount,
          fromDonors: amount.nullable(),
          fromCollections: amount.nullable(),
        }),
      )
      .refine(
        (years) => years.every((y, i) => i === 0 || years[i - 1].year < y.year),
        "must be oldest first, once each",
      ),
    pulsUrl: z.url({ protocol: /^https$/ }),
    pastoralUrl: z.url({ protocol: /^https$/ }),
  })
  .superRefine((page, ctx) => {
    if (!page.asOf.startsWith(`${page.year}-`)) {
      ctx.addIssue({ code: "custom", path: ["asOf"], message: `must be in ${page.year}, the projects' year` });
    }
    // Each project and the regular gifts have their own symbol.
    const taken = new Set(page.projects.map((p) => p.variableSymbol));
    page.projects.forEach((project, i) => {
      if (page.projects.slice(0, i).some((p) => p.variableSymbol === project.variableSymbol)) {
        ctx.addIssue({ code: "custom", path: ["projects", i, "variableSymbol"], message: "is used twice" });
      }
    });
    if (taken.has(page.regularGifts.variableSymbol)) {
      ctx.addIssue({ code: "custom", path: ["regularGifts", "variableSymbol"], message: "is a project's symbol" });
    }
  }) satisfies z.ZodType<SupportPage>;

export const supportFileSchema = z.strictObject({ support: supportPageSchema });

const recorded = amount.nullable();

const pastProjectSchema = z.strictObject({
  id: text,
  title: text,
  place: placeSchema,
  summary: text,
  years: z
    .array(
      z.strictObject({
        year: z.int(),
        works: text,
        budget: recorded,
        grants: recorded,
        gifts: recorded,
        costs: amount,
      }),
    )
    .min(1)
    // Newest first; a year may have two rows (two stages of the same year).
    .refine((years) => years.every((y, i) => i === 0 || years[i - 1].year >= y.year), "must be newest first"),
}) satisfies z.ZodType<PastProject>;

export const supportArchiveFileSchema = z
  .strictObject({ projects: z.array(pastProjectSchema) })
  .superRefine(({ projects }, ctx) => refuseRepeats(projects, (p) => p.id, ["projects"], ctx));

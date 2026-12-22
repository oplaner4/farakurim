import { describe, expect, it } from "vitest";
import { problemPaths } from "@/test/content-checks";
import { parishFileSchema } from "./schema";

const file = {
  parish: {
    name: "Farnost",
    villages: [{ name: "Kuřim", href: "https://www.kurim.cz/", description: "Stránky města" }],
    bankAccount: "247704317/0300",
    ico: "49461362",
  },
  contacts: {
    street: "Křížkovského 55/5",
    postalCode: "664 34",
    town: "Kuřim",
    venue: "kurim-fara",
    mapEmbed: "https://mapy.com/cs/turisticka?id=1&frame=1",
    phone: "723 661 146",
    email: "fara@example.cz",
    officeHours: [{ weekday: 4, from: "9:00", to: "10:00", note: "mimo léto", closed: { from: "07-01", to: "08-31" } }],
    officeHoursOther: "jindy dle domluvy",
  },
  priest: { name: "Jan Novák", role: "duchovní správce farnosti" },
  socialLinks: [{ label: "Facebook", href: "https://www.facebook.com/groups/1" }],
  webmaster: { name: "Jan Novák", email: "web@example.cz" },
  carouselSlides: [{ file: "1.webp", alt: "Kostel" }],
};
type File = typeof file;

/** The paths of the problems of the file with `change` made to a copy of it. */
const problems = (change: (data: File) => void) => {
  const data = structuredClone(file);
  change(data);
  return problemPaths(parishFileSchema.safeParse(data));
};

describe("parishFileSchema", () => {
  it("accepts a file", () => {
    expect(parishFileSchema.parse(file)).toEqual(file);
    expect(problems((d) => (d.parish.bankAccount = "19-247704317/0300"))).toEqual([]);
  });

  it("refuses an unknown key", () => {
    expect(problems((d) => Object.assign(d, { links: {} }))).toEqual([""]);
    expect(problems((d) => Object.assign(d.contacts, { fax: "1" }))).toEqual(["contacts"]);
  });

  it.each<[string, (d: File) => void]>([
    ["parish.villages.0.href", (d) => (d.parish.villages[0].href = "http://www.kurim.cz/")],
    ["parish.villages", (d) => (d.parish.villages = [])],
    ["parish.bankAccount", (d) => (d.parish.bankAccount = "247704317")],
    ["parish.ico", (d) => (d.parish.ico = "4946136")],
    ["contacts.postalCode", (d) => (d.contacts.postalCode = "66434")],
    ["contacts.venue", (d) => (d.contacts.venue = "Fara Kuřim")],
    ["contacts.mapEmbed", (d) => (d.contacts.mapEmbed = "https://example.com/?u=https://mapy.com/")],
    ["contacts.phone", (d) => (d.contacts.phone = "")],
    ["contacts.phone", (d) => (d.contacts.phone = "723661146")],
    ["contacts.email", (d) => (d.contacts.email = "fara")],
    ["contacts.officeHours.0.weekday", (d) => (d.contacts.officeHours[0].weekday = 7)],
    ["contacts.officeHours.0.from", (d) => (d.contacts.officeHours[0].from = "9")],
    ["contacts.officeHours.0.closed.to", (d) => (d.contacts.officeHours[0].closed.to = "8-31")],
    ["priest.name", (d) => (d.priest.name = " ")],
    ["socialLinks.0.href", (d) => (d.socialLinks[0].href = "/facebook/")],
    ["socialLinks.0.label", (d) => (d.socialLinks[0].label = "TikTok")],
    ["socialLinks.1", (d) => d.socialLinks.push({ ...d.socialLinks[0] })],
    ["webmaster.email", (d) => (d.webmaster.email = "web")],
    ["carouselSlides", (d) => (d.carouselSlides = [])],
    ["carouselSlides.0.alt", (d) => (d.carouselSlides[0].alt = "")],
    ["carouselSlides.0.file", (d) => (d.carouselSlides[0].file = "../1.webp")],
    ["carouselSlides.1", (d) => d.carouselSlides.push({ ...d.carouselSlides[0] })],
  ])("refuses a bad %s", (path, change) => {
    expect(problems(change)).toEqual([path]);
  });

  it("refuses office hours that do not end after they start, comparing the times", () => {
    const hours = (from: string, to: string) => {
      const data = structuredClone(file);
      Object.assign(data.contacts.officeHours[0], { from, to });
      return parishFileSchema.safeParse(data);
    };
    expect(hours("9:00", "10:00").success).toBe(true);
    for (const result of [hours("10:00", "9:00"), hours("9:00", "9:00")]) {
      expect(problemPaths(result)).toEqual(["contacts.officeHours.0.to"]);
      expect(result.error?.issues[0].message).toBe("must end after it starts");
    }
  });
});

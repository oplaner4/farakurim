import { describe, expect, it } from "vitest";
import { newsEvent, sokolovna } from "@/test/fixtures";
import { eventJsonLd, parishJsonLd } from "./structured-data";

const URL = "https://farakurim.cz/aktuality/hody-v-ceske/";
const NAME = "Farnost";

describe("eventJsonLd", () => {
  it("takes the address and position of the venue, naming the place", () => {
    expect(
      eventJsonLd(newsEvent({ place: "Česká, sokolovna", venue: "ceska-sokolovna" }), URL, NAME, sokolovna).location,
    ).toEqual({
      "@type": "Place",
      name: "Česká, sokolovna",
      address: {
        "@type": "PostalAddress",
        streetAddress: "Hlavní 1",
        postalCode: "664 31",
        addressLocality: "Česká",
        addressCountry: "Česko",
      },
      geo: { "@type": "GeoCoordinates", latitude: 49.28, longitude: 16.56 },
    });
    expect(eventJsonLd(newsEvent({}), URL, NAME).location).toEqual({
      "@type": "Place",
      name: "Česká, náves",
      address: "Česká, náves",
    });
  });

  it("names the parish as the organizer", () => {
    expect(eventJsonLd(newsEvent({}), URL, "Farnost").organizer.name).toBe("Farnost");
  });

  it("makes a root-relative poster absolute", () => {
    const poster = { src: "/uploads/aktuality/hody-ceska-plakat.webp", alt: "Plakát" };
    expect(eventJsonLd(newsEvent({ poster }), URL, NAME).image).toBe(
      "https://farakurim.cz/uploads/aktuality/hody-ceska-plakat.webp",
    );
  });

  it("keeps an absolute poster and omits a missing one", () => {
    const poster = { src: "https://example.cz/plakat.webp", alt: "Plakát" };
    expect(eventJsonLd(newsEvent({ poster }), URL, NAME).image).toBe("https://example.cz/plakat.webp");
    expect(eventJsonLd(newsEvent({}), URL, NAME)).not.toHaveProperty("image");
  });

  it("marks a cancelled or postponed event", () => {
    expect(eventJsonLd(newsEvent({ change: { status: "cancelled" } }), URL, NAME).eventStatus).toBe(
      "https://schema.org/EventCancelled",
    );
    const moved = eventJsonLd(
      newsEvent({ change: { status: "moved", previousStart: "2026-10-11", previousStartTime: "9:30" } }),
      URL,
      NAME,
    );
    expect(moved.eventStatus).toBe("https://schema.org/EventRescheduled");
    expect(moved.previousStartDate).toBe("2026-10-11T09:30+02:00");
    const movedDay = eventJsonLd(newsEvent({ change: { status: "moved", previousStart: "2026-10-11" } }), URL, NAME);
    expect(movedDay.previousStartDate).toBe("2026-10-11");
    expect(eventJsonLd(newsEvent({}), URL, NAME)).not.toHaveProperty("eventStatus");
  });

  it("dates a one-day event with its Prague times, and a multi-day one by its days", () => {
    const timed = eventJsonLd(newsEvent({ startTime: "18:00", endTime: "20:00" }), URL, NAME);
    expect([timed.startDate, timed.endDate]).toEqual(["2026-10-18T18:00+02:00", "2026-10-18T20:00+02:00"]);
    const winter = eventJsonLd(newsEvent({ start: "2026-11-01", startTime: "9:30" }), URL, NAME);
    expect([winter.startDate, winter.endDate]).toEqual(["2026-11-01T09:30+01:00", "2026-11-01"]);
    const allDay = eventJsonLd(newsEvent({}), URL, NAME);
    expect([allDay.startDate, allDay.endDate]).toEqual(["2026-10-18", "2026-10-18"]);
    const days = eventJsonLd(newsEvent({ end: "2026-10-19", startTime: "18:00", endTime: "20:00" }), URL, NAME);
    expect([days.startDate, days.endDate]).toEqual(["2026-10-18", "2026-10-19"]);
  });
});

describe("parishJsonLd", () => {
  // Made-up data: a content change of the real one (parish.json) must not fail this test.
  const data = {
    parish: { name: "Farnost" },
    contacts: {
      street: "Farní 1",
      postalCode: "664 34",
      town: "Kuřim",
      venue: "fara",
      mapEmbed: "https://mapy.com/x",
      phone: "723 000 111",
      email: "fara@example.cz",
      officeHours: [
        { weekday: 1, from: "9:00", to: "10:00" },
        { weekday: 4, from: "19:00", to: "20:00", closed: { from: "07-01", to: "08-31" } },
      ],
      officeHoursOther: "jindy dle domluvy",
    },
  };
  const church = parishJsonLd("https://farakurim.cz/kontakty/", "2026-10-14", data);

  it("describes the parish with one id on every page", () => {
    expect(church).toMatchObject({
      "@type": "Church",
      "@id": "https://farakurim.cz/#farnost",
      url: "https://farakurim.cz/kontakty/",
      address: { streetAddress: "Farní 1", postalCode: "664 34", addressLocality: "Kuřim" },
      email: "fara@example.cz",
    });
    expect(parishJsonLd("https://farakurim.cz/", "2026-10-14", data)["@id"]).toBe(church["@id"]);
  });

  it("gives the phone in international form and the office hours with a break limited to its season", () => {
    expect(church.telephone).toBe("+420723000111");
    expect(church.openingHoursSpecification).toEqual([
      {
        "@type": "OpeningHoursSpecification",
        dayOfWeek: "https://schema.org/Monday",
        opens: "09:00",
        closes: "10:00",
      },
      {
        "@type": "OpeningHoursSpecification",
        dayOfWeek: "https://schema.org/Thursday",
        opens: "19:00",
        closes: "20:00",
        validFrom: "2026-09-01",
        validThrough: "2027-06-30",
      },
    ]);
  });

  it("never publishes a slot as open during its summer break", () => {
    const thursday = parishJsonLd("https://farakurim.cz/", "2027-07-15", data).openingHoursSpecification[1];
    expect(thursday).toMatchObject({ validFrom: "2027-09-01", validThrough: "2028-06-30" });
  });
});

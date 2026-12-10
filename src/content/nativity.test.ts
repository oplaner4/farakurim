import { describe, expect, it } from "vitest";
import { nativityAlbums, nativitySeasons, oldSiteContestResults } from "./nativity";
import { duplicates, isClock, isSorted } from "@/test/content-checks";
import { isReelUrl } from "@/lib/nativity/videos";
import { clockMinutes } from "@/lib/shared/clock";
import { isIsoDate } from "@/lib/shared/prague";
import { isUpload } from "@/lib/shared/uploads";

describe("Betlémy (nativity.ts)", () => {
  it("lists the seasons once each, newest first, with consecutive editions", () => {
    const years = nativitySeasons.map((s) => s.year);
    expect(duplicates(years)).toEqual([]);
    expect(isSorted(years, (a, b) => a > b)).toBe(true);
    for (const s of nativitySeasons) expect(s.edition, String(s.year)).toBe(s.year - 2019);
  });

  it("opens each season on valid days in order, in December and January after its 1. 11.", () => {
    for (const { year, openingDays } of nativitySeasons) {
      const dates = openingDays.map((d) => d.date);
      const wrong = openingDays.filter(
        (d) =>
          !isIsoDate(d.date) ||
          !isClock(d.from) ||
          !isClock(d.to) ||
          clockMinutes(d.to) <= clockMinutes(d.from) ||
          !(d.date.startsWith(`${year}-12-`) || d.date.startsWith(`${year + 1}-01-`)),
      );
      expect(wrong, String(year)).toEqual([]);
      expect(dates.length, String(year)).toBeGreaterThan(0);
      expect(
        isSorted(dates, (a, b) => a < b),
        String(year),
      ).toBe(true);
    }
  });

  it("reserves valid times for schools and nurseries, in date order, in December", () => {
    for (const { year, schoolVisits = [] } of nativitySeasons) {
      const slots = schoolVisits.flatMap((v) => [v.schools, v.nurseries].flatMap((t) => (t ? [t] : [])));
      expect(
        schoolVisits.filter(
          (v) => !isIsoDate(v.date) || !v.date.startsWith(`${year}-12-`) || !(v.schools || v.nurseries),
        ),
        String(year),
      ).toEqual([]);
      expect(
        slots.filter((t) => !isClock(t.from) || !isClock(t.to) || clockMinutes(t.to) <= clockMinutes(t.from)),
        String(year),
      ).toEqual([]);
      expect(
        isSorted(
          schoolVisits.map((v) => v.date),
          (a, b) => a < b,
        ),
        String(year),
      ).toBe(true);
    }
  });

  it("gives each season valid dates for the shared scene and the mass", () => {
    for (const { year, sharedScene, intentionsMass, planUrl, planImage } of nativitySeasons) {
      const dates = [sharedScene.from, sharedScene.to, ...(intentionsMass ? [intentionsMass.date] : [])];
      expect(
        dates.filter((d) => !isIsoDate(d)),
        String(year),
      ).toEqual([]);
      expect(sharedScene.from <= sharedScene.to, String(year)).toBe(true);
      if (intentionsMass) expect(isClock(intentionsMass.time), String(year)).toBe(true);
      expect(/^\d{3} \d{3} \d{3}$/.test(sharedScene.phone), String(year)).toBe(true);
      expect(isUpload(planUrl), String(year)).toBe(true);
      if (planImage) expect(isUpload(planImage), String(year)).toBe(true);
    }
  });

  it("links the photos as uploads of the season's own folder", () => {
    for (const {
      year,
      photo,
      photos,
      contest,
      novelty,
      exhibitors = [],
      videos = [],
      prayerPlace,
    } of nativitySeasons) {
      const all = [
        photo,
        novelty?.photo,
        prayerPlace?.photo,
        ...(photos ?? []),
        ...(contest?.candidates ?? []).map((c) => c.photo),
        ...exhibitors.map((e) => e.photo),
      ]
        .flatMap((p) => (p ? [p.small, p.large] : []))
        .concat(videos.flatMap((v) => (v.poster ? [v.poster] : [])));
      expect(
        all.filter((p) => !isUpload(p) || !p.startsWith(`/uploads/betlemy/${year}/`)),
        String(year),
      ).toEqual([]);
      if (photo) expect(photo.alt.trim(), String(year)).not.toBe("");
      if (novelty?.photo) expect(novelty.photo.alt.trim(), String(year)).not.toBe("");
      if (prayerPlace) expect(prayerPlace.photo.alt.trim(), String(year)).not.toBe("");
    }
  });

  it("names each exhibitor once, with a tag and a teaser", () => {
    for (const { year, exhibitors = [] } of nativitySeasons) {
      expect(duplicates(exhibitors.map((e) => e.name)), String(year)).toEqual([]);
      expect(
        exhibitors.filter((e) => !e.tag.trim() || !e.teaser.trim() || e.text?.some((p) => !p.trim())),
        String(year),
      ).toEqual([]);
    }
  });

  it("links each video as a clean reel URL, once", () => {
    for (const { year, videos = [] } of nativitySeasons) {
      expect(
        videos.filter((v) => !isReelUrl(v.url) || !v.title.trim() || (v.poster && !isUpload(v.poster))),
        String(year),
      ).toEqual([]);
      expect(duplicates(videos.map((v) => v.url)), String(year)).toEqual([]);
    }
  });

  it("numbers the contest's candidates 1, 2, 3 … in order", () => {
    for (const { year, contest } of nativitySeasons) {
      if (!contest) continue;
      expect(
        contest.candidates.map((c) => c.number),
        String(year),
      ).toEqual(contest.candidates.map((_, i) => i + 1));
    }
  });

  it("puts three of the contest's candidates on a podium, by votes", () => {
    for (const { year, contest } of nativitySeasons) {
      if (!contest?.results) continue;
      const numbers = contest.results.map((r) => r.number);
      expect(duplicates(numbers), String(year)).toEqual([]);
      expect(
        numbers.filter((n) => !contest.candidates.some((c) => c.number === n)),
        String(year),
      ).toEqual([]);
      expect(contest.results.length, String(year)).toBe(3);
      expect(
        isSorted(contest.results, (a, b) => a.votes >= b.votes),
        String(year),
      ).toBe(true);
    }
  });

  it("links the albums on the parish's Zonerama profile, newest first", () => {
    const album = /^https:\/\/eu\.zonerama\.com\/FarnostKurim\/Album\/\d+$/;
    expect(nativityAlbums.filter((a) => !album.test(a.url))).toEqual([]);
    expect(isSorted(nativityAlbums, (a, b) => a.year > b.year)).toBe(true);
    expect(isSorted(oldSiteContestResults, (a, b) => a.year > b.year)).toBe(true);
  });
});

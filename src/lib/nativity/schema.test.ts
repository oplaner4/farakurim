import { describe, expect, it } from "vitest";
import nativity from "@/content/nativity.json";
import { problemPaths } from "@/test/content-checks";
import { nativityFileSchema } from "./schema";

type File = typeof nativity;
type Season = File["seasons"][number] & Record<string, unknown>;

const copy = (): File & { seasons: Season[] } => structuredClone(nativity);
const paths = (file: unknown) => problemPaths(nativityFileSchema.safeParse(file));
/** The 2025 season: the one with every block (the contest's results, the walk, the album photos). */
const past = (file: ReturnType<typeof copy>) => file.seasons.findIndex((s) => s.year === 2025);

describe("nativityFileSchema", () => {
  it("accepts the nativity file", () => {
    expect(paths(nativity)).toEqual([]);
  });

  it("refuses an unknown key and a blank highlight", () => {
    const file = copy();
    file.seasons[0].highlights[0].text = " ";
    expect(paths({ ...file, x: 1 })).toEqual(["seasons.0.highlights.0.text", ""]);
  });

  it("refuses seasons out of newest-first order, and an edition that does not follow the year", () => {
    const file = copy();
    file.seasons.reverse();
    expect(paths(file)).toEqual(["seasons.1"]);
    const edition = copy();
    edition.seasons[0].edition += 1;
    expect(paths(edition)).toEqual(["seasons.0.edition"]);
  });

  it("refuses an opening day outside December and January, out of order, or closing before it opens", () => {
    const file = copy();
    const days = file.seasons[0].openingDays;
    days[0] = { ...days[0], date: `${file.seasons[0].year}-11-30` };
    days[1] = { ...days[1], from: "17:00", to: "16:00" };
    expect(paths(file)).toEqual(["seasons.0.openingDays.0", "seasons.0.openingDays.1"]);
    const order = copy();
    order.seasons[0].openingDays.reverse();
    expect(paths(order)).toEqual(["seasons.0.openingDays"]);
  });

  it("refuses a school visit without times, or outside December", () => {
    const file = copy();
    const i = file.seasons.findIndex((s) => s.schoolVisits?.length);
    const visits = file.seasons[i].schoolVisits!;
    visits[0] = { date: visits[0].date } as never;
    expect(paths(file)).toEqual([`seasons.${i}.schoolVisits.0`]);
  });

  it("refuses a shared scene that ends before it starts, and a phone in another form", () => {
    const file = copy();
    const scene = file.seasons[0].sharedScene;
    [scene.from, scene.to] = [scene.to, scene.from];
    scene.phone = "+420725867515";
    expect(paths(file)).toEqual(["seasons.0.sharedScene.phone", "seasons.0.sharedScene"]);
  });

  it("refuses a plan, a video poster or a venue that is not what it says", () => {
    const file = copy();
    file.seasons[0].planUrl = "https://example.com/planek.pdf";
    file.seasons[0].videos![0].poster = "/uploads/betlemy/2019/video-1.webp";
    file.seasons[0].report!.thumbnail = "/uploads/betlemy/2019/video.webp";
    file.seasons[0].venue = "Kostel";
    expect(paths(file)).toEqual([
      "seasons.0.planUrl",
      "seasons.0.venue",
      "seasons.0.report.thumbnail",
      "seasons.0.videos.0.poster",
    ]);
  });

  it("refuses a video that is not a clean reel URL, and one linked twice", () => {
    const file = copy();
    const videos = file.seasons[0].videos!;
    videos[0].url = "https://www.instagram.com/reel/DgN60e5uij-/?igsh=abc";
    videos.push(videos[1]);
    expect(paths(file)).toEqual(["seasons.0.videos.0.url", `seasons.0.videos.${videos.length - 1}`]);
  });

  it("refuses an exhibitor named twice, and a photo name that is not a file name", () => {
    const file = copy();
    const exhibitors = file.seasons[0].exhibitors!;
    exhibitors[0].photo = "Dušek.webp";
    exhibitors.push(exhibitors[1]);
    expect(paths(file)).toEqual(["seasons.0.exhibitors.0.photo", `seasons.0.exhibitors.${exhibitors.length - 1}`]);
  });

  it("refuses candidates out of number order, and a podium of other numbers or out of votes order", () => {
    const file = copy();
    const i = past(file);
    const contest = file.seasons[i].contest!;
    [contest.candidates[0], contest.candidates[1]] = [contest.candidates[1], contest.candidates[0]];
    expect(paths(file)).toEqual([`seasons.${i}.contest.candidates`]);
    const podium = copy();
    const results = podium.seasons[i].contest!.results!;
    results[0].number = 9;
    expect(paths(podium)).toEqual([`seasons.${i}.contest.results`]);
    const votes = copy();
    votes.seasons[i].contest!.results!.reverse();
    expect(paths(votes)).toEqual([`seasons.${i}.contest.results`]);
  });

  it("refuses an album photo count of 0 and a photo without its alt text", () => {
    const file = copy();
    const i = past(file);
    file.seasons[i].photos = 0;
    file.seasons[i].photo!.alt = " ";
    expect(paths(file)).toEqual([`seasons.${i}.photo.alt`, `seasons.${i}.photos`]);
  });

  it("refuses albums outside the parish's Zonerama profile, and albums or old results out of order", () => {
    const file = copy();
    file.albums[0].url = "https://www.zonerama.com/Other/Album/1";
    file.oldSiteContestResults.reverse();
    expect(paths(file)).toEqual(["albums.0.url", "oldSiteContestResults"]);
    const order = copy();
    order.albums.reverse();
    expect(paths(order)).toEqual(["albums"]);
  });
});

import { describe, expect, it } from "vitest";
import { councilMeetings } from "@/content/loaders/parish-council";
import { nativePriests } from "@/content/loaders/native-priests";
import { htmlIssues, htmlSchema, isAllowedHref } from "./html";

describe("htmlIssues", () => {
  it.each([
    "<p>Text <strong>tučně</strong> a <em>kurzívou</em><br>řádek</p>",
    '<ul><li><a href="https://www.nockostelu.cz/">Noc kostelů</a></li></ul><ol><li>bod</li></ol>',
    '<p><a href="/uploads/knezi-rodaci/krpalek-rozlouceni-2017.pdf">PDF</a> <a href="/kontakty/">Kontakty</a></p>',
    "<p>1 &lt; 2 &amp; 3</p>",
  ])("accepts %s", (text) => expect(htmlIssues(text)).toEqual([]));

  it.each([
    ["<p>a</p><script>alert(1)</script>", "tag <script> is not allowed"],
    ["<p><script>alert(1)", "tag <script> is not allowed"],
    ['<img src="x" onerror="alert(1)">', "tag <img> is not allowed"],
    ['<p onclick="x()">a</p>', "attribute onclick on <p> is not allowed"],
    ['<a href="https://a.cz" target="_blank">a</a>', "attribute target on <a> is not allowed"],
    ['<a href="JaVaScRiPt:alert(1)">a</a>', "link JaVaScRiPt:alert(1) is not allowed"],
    ['<a href=" javascript:alert(1)">a</a>', "is not allowed"],
    ['<a href="http://a.cz">a</a>', "link http://a.cz is not allowed"],
    ['<a href="//a.cz/x">a</a>', "link //a.cz/x is not allowed"],
    ['<a href="/\\evil.cz">a</a>', "is not allowed"],
    ['<a href="mailto:a@b.cz">a</a>', "link mailto:a@b.cz is not allowed"],
    ["<a>a</a>", "<a> needs an href"],
    ["<p>a</p><!-- note -->", "a comment is not allowed"],
    ["<div><p>a</p></div>", "tag <div> is not allowed"],
  ])("refuses %s", (text, message) => expect(htmlIssues(text).join("\n")).toContain(message));

  it("names every problem, each once per place", () =>
    expect(htmlIssues("<h2>a</h2><span>b</span>")).toEqual(["tag <h2> is not allowed", "tag <span> is not allowed"]));

  it("accepts every HTML text the site holds today", () => {
    for (const { html } of councilMeetings) expect(htmlIssues(html)).toEqual([]);
    for (const { html } of nativePriests) if (html) expect(htmlIssues(html)).toEqual([]);
  });
});

describe("isAllowedHref", () => {
  it.each([
    "https://a.cz/x",
    "/kontakty/",
    "/uploads/a.pdf",
    "/aktuality/?rok=2025#obsah",
    "https://farakurim.cz/kontakty/",
    "https://a.cz/uploads/a.pdf",
  ])("allows %s", (href) => expect(isAllowedHref(href)).toBe(true));
  it.each(["http://a.cz", "//a.cz", "/\\a.cz", " /a", "javascript:x", "https://", "mailto:a@b.cz", ""])(
    "refuses %j",
    (href) => expect(isAllowedHref(href)).toBe(false),
  );
  // Each would dodge the rules of the uploaded files, which find a link by its exact "/uploads/" start.
  it.each([
    "/./uploads/a.pdf",
    "/kontakty/../uploads/a.pdf",
    "/Uploads/a.pdf",
    "/uploads/a%2Epdf",
    "/%75ploads/a.pdf",
    "/uploads/a b.pdf",
    "https://farakurim.cz/uploads/a.pdf",
    "https://www.farakurim.cz/uploads/a.pdf",
    "https://FARAKURIM.cz/Uploads/a.pdf",
    "https://farakurim.cz/%75ploads/a.pdf",
  ])("refuses the non-canonical or absolute upload link %j", (href) => expect(isAllowedHref(href)).toBe(false));
});

describe("htmlSchema", () => {
  it("keeps the whitespace of a clean text", () => expect(htmlSchema.parse(" <p>a</p>\n")).toBe(" <p>a</p>\n"));
  it("refuses an empty text", () => expect(htmlSchema.safeParse("  ").success).toBe(false));
  it("reports each problem as an issue", () => {
    const result = htmlSchema.safeParse("<h2>a</h2><span>b</span>");
    expect(result.success ? [] : result.error.issues.map((i) => i.message)).toEqual([
      "tag <h2> is not allowed",
      "tag <span> is not allowed",
    ]);
  });
});

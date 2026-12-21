import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { docxWithBody, wordml } from "../test-helpers/documents";
import { freshTempDir } from "../test-helpers/files";
import { dkimSigned, fakeDkimResolver as resolver, fakeMailbox, mailMessage } from "../test-helpers/mail";
import { fetchChangeMail, judgeChangeMail } from "./change-mail";

const parish = "fara.kurim@seznam.cz";

const mail = (options: {
  from?: string;
  files?: (string | { name: string; content: Buffer })[];
  subject?: string;
  text?: string;
  date?: string;
}) =>
  dkimSigned(
    mailMessage({
      from: options.from ?? parish,
      files: options.files ?? [],
      subject: options.subject ?? "Změna kontaktu",
      text: options.text,
      date: options.date,
    }),
    "seznam.cz",
  );

describe("judgeChangeMail", () => {
  it("accepts a subject and a text", async () => {
    expect(await judgeChangeMail(await mail({ text: "Nové číslo je 123." }), { resolver })).toMatchObject({
      kind: "change",
      subject: "Změna kontaktu",
      body: "Nové číslo je 123.",
      attachments: [],
      ignored: [],
    });
  });

  it("accepts a subject and a readable attachment without a text", async () => {
    const verdict = await judgeChangeMail(await mail({ files: ["Foto.PNG"] }), { resolver });
    expect(verdict).toMatchObject({ kind: "change", body: "", attachments: [{ name: "Foto.PNG" }] });
  });

  it("is incomplete without a subject, or with a subject and nothing readable", async () => {
    expect((await judgeChangeMail(await mail({ subject: "", text: "Text" }), { resolver })).kind).toBe("incomplete");
    expect((await judgeChangeMail(await mail({ files: ["a.xlsx"] }), { resolver })).kind).toBe("incomplete");
  });

  it("lists the extension of every other attachment, never its name", async () => {
    const verdict = await judgeChangeMail(await mail({ text: "Text", files: ["Tajné.XLSX", "b.zip", "c"] }), {
      resolver,
    });
    expect(verdict).toMatchObject({ kind: "change", ignored: [".xlsx", ".zip", ""] });
  });

  it("passes on the sender check's refusal", async () => {
    const stranger = await mail({ from: "x@seznam.cz", text: "Text" });
    expect(await judgeChangeMail(stranger, { resolver })).toEqual({ kind: "rejected", reason: "sender" });
  });

  it("turns a DOCX into HTML and ignores one that cannot be read", async () => {
    const good = { name: "Změny.docx", content: docxWithBody(wordml.p("Nový odstavec")) };
    const verdict = await judgeChangeMail(await mail({ files: [good] }), { resolver });
    if (verdict.kind !== "change") throw new Error("expected a change");
    expect(verdict.attachments).toHaveLength(1);
    expect(verdict.attachments[0].name).toBe("Změny.html");
    expect(verdict.attachments[0].content.toString()).toContain("Nový odstavec");

    const broken = await judgeChangeMail(await mail({ text: "Text", files: ["rozbite.docx"] }), { resolver });
    expect(broken).toMatchObject({ kind: "change", attachments: [], ignored: [".docx"] });
    expect((await judgeChangeMail(await mail({ files: ["rozbite.docx"] }), { resolver })).kind).toBe("incomplete");
  });

  it("writes no image bytes into a DOCX's HTML and puts each block on its own line", async () => {
    const png = new Uint8Array(20_000).fill(7);
    const body = wordml.p("Zápis z rady") + wordml.p(wordml.image("rIdImg", "Logo farnosti")) + wordml.p("Konec");
    const docx = { name: "Zápis.docx", content: docxWithBody(body, {}, { rIdImg: png }) };
    const verdict = await judgeChangeMail(await mail({ files: [docx] }), { resolver });
    if (verdict.kind !== "change") throw new Error("expected a change");
    const html = verdict.attachments[0].content.toString();
    expect(html).not.toContain("data:");
    expect(html).toContain('alt="Logo farnosti"');
    expect(html.length).toBeLessThan(1000);
    expect(html.split("\n")).toEqual(expect.arrayContaining(["<p>Zápis z rady</p>", "<p>Konec</p>"]));
  });
});

describe("fetchChangeMail", () => {
  const dir = freshTempDir("change-mail");

  it("writes the oldest change with its attachments and leaves the others unread", async () => {
    const docx = { name: "Nový text.docx", content: docxWithBody(wordml.p("Odstavec z Wordu")) };
    const { mailbox } = fakeMailbox([
      { uid: 2, source: await mail({ from: "x@seznam.cz", text: "Tajné" }) },
      { uid: 3, source: await mail({ files: [docx, "Foto.JPEG", "t.xlsx"], text: "Změňte to." }) },
      { uid: 4, source: await mail({ subject: "", text: "Bez předmětu" }) },
      { uid: 5, source: await mail({ text: "Později", date: "Sat, 17 Oct 2026 08:00:00 +0000" }) },
    ]);
    const outcome = await fetchChangeMail(mailbox, dir(), { resolver });
    expect(outcome).toMatchObject({
      mailUid: 3,
      date: "2026-10-16",
      rejected: [2, 4],
      incomplete: [4],
      knownDkim: [],
      remaining: 1,
    });
    expect(readFileSync(join(dir(), "subject.txt"), "utf8")).toBe("Změna kontaktu");
    expect(readFileSync(join(dir(), "body.txt"), "utf8")).toBe("Změňte to.");
    expect(readFileSync(join(dir(), "ignored.txt"), "utf8")).toBe(".xlsx\n");
    expect(readdirSync(join(dir(), "attachments"))).toEqual(["01-novy-text.html", "02-foto.jpg"]);
    expect(readFileSync(join(dir(), "attachments", "01-novy-text.html"), "utf8")).toContain("Odstavec z Wordu");
    expect(JSON.stringify(outcome)).not.toMatch(/Tajné|x@seznam|Bez předmětu|Změna|Nový|Foto|xlsx/);
  });

  it("names a known sender whose DKIM check failed and writes nothing without a change", async () => {
    const raw = await dkimSigned(mailMessage({ from: parish, files: [], text: "Text" }), "gmail.com");
    const { mailbox } = fakeMailbox([{ uid: 7, source: raw }]);
    const outcome = await fetchChangeMail(mailbox, dir(), { resolver });
    expect(outcome).toMatchObject({ rejected: [7], knownDkim: [parish], remaining: 0 });
    expect(outcome.mailUid).toBeUndefined();
    expect(existsSync(join(dir(), "subject.txt"))).toBe(false);
  });
});

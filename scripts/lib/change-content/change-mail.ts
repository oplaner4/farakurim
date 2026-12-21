// Fetches the change e-mails of the change mailbox over IMAP (../mail/imap.ts), one mail at a time: `fetchChangeMail`
// judges every unseen message and writes the oldest change mail's subject, text and attachments to a folder for the
// unattended parish-change-content run; it moves nothing (the `file` action files the messages). A change mail comes
// from one of CHANGE_SENDERS with its provider's DKIM signature and holds a subject and either a text or a readable
// attachment. A DOCX is handed on as the HTML mammoth makes of it, its images reduced to their alt text. The outcome carries uids, dates, kinds and the
// addresses of known senders only, never a subject, a text, an attachment name or a stranger's address.

import { mkdirSync, writeFileSync } from "node:fs";
import { extname, join } from "node:path";
import { format } from "date-fns";
import type { DNSResolver } from "mailauth";
import { simpleParser } from "mailparser";
import mammoth from "mammoth";
import { inPrague } from "@/lib/shared/prague";
import { parseCommandLine } from "../command";
import { attachmentFile } from "../mail/attachments";
import { MAILBOX_OPTIONS, mailboxCommand, runMailboxCommand, type MailboxCommand } from "../mail/command";
import type { Mailbox } from "../mail/imap";
import { CHANGE_SENDERS, judgeSender, type SenderVerdict } from "../mail/senders";
import { mailStamp as stamp } from "../mail/stamp";
import { mailText } from "../mail/text";

/** The readable attachment types, each with the extension it is written under (a DOCX is written as HTML). */
const READABLE_TYPES: Readonly<Record<string, string>> = {
  ".pdf": ".pdf",
  ".png": ".png",
  ".jpg": ".jpg",
  ".jpeg": ".jpg",
  ".webp": ".webp",
  ".docx": ".html",
  /** What a converted DOCX is called (see ChangeMailVerdict). */
  ".html": ".html",
};

export type ChangeMailVerdict =
  | {
      kind: "change";
      date: Date;
      subject: string;
      body: string;
      /** The readable attachments; a DOCX under the name `<name>.html` with its HTML as content. */
      attachments: { name: string; content: Buffer }[];
      /** The lower-case extension of every attachment not handed on (`""` for none), never a name. */
      ignored: string[];
    }
  | { kind: "incomplete"; date: Date }
  | Extract<SenderVerdict, { kind: "rejected" }>;

/** Writes an image as an `<img>` with its alt text and no source: its bytes would bury the text. */
const NO_IMAGE_BYTES = mammoth.images.imgElement(async () => ({ src: "" }));

/** The closing tags that end a line of the HTML, so it reads line by line. */
const BLOCK_END = /<\/(?:p|h[1-6]|li|ul|ol|table|tr|blockquote)>/g;

/** The HTML of a DOCX (images without their bytes, one block a line), or undefined for a file mammoth cannot read. */
async function docxHtml(buffer: Buffer): Promise<Buffer | undefined> {
  try {
    const { value } = await mammoth.convertToHtml({ buffer }, { convertImage: NO_IMAGE_BYTES });
    return Buffer.from(value.replace(BLOCK_END, "$&\n"));
  } catch {
    return undefined;
  }
}

/** Judges one raw message of the change mailbox; `resolver` answers the DKIM key lookups (real DNS by default). */
export async function judgeChangeMail(
  raw: Buffer,
  { resolver }: { resolver?: DNSResolver } = {},
): Promise<ChangeMailVerdict> {
  const sender = await judgeSender(raw, CHANGE_SENDERS, { resolver });
  if (sender.kind === "rejected") return sender;
  const mail = await simpleParser(raw);
  const date = mail.date ?? new Date(0);
  const subject = (mail.subject ?? "").trim();
  const body = mailText(mail.text ?? "");
  const attachments: { name: string; content: Buffer }[] = [];
  const ignored: string[] = [];
  for (const { filename = "", content } of mail.attachments) {
    const ext = extname(filename).toLowerCase();
    if (ext === ".docx") {
      const html = await docxHtml(content);
      if (html) attachments.push({ name: `${filename.slice(0, -ext.length)}.html`, content: html });
      else ignored.push(ext);
    } else if (ext in READABLE_TYPES && ext !== ".html") attachments.push({ name: filename, content });
    else ignored.push(ext);
  }
  if (!subject || (!body && !attachments.length)) return { kind: "incomplete", date };
  return { kind: "change", date, subject, body, attachments, ignored };
}

export type ChangeMailOutcome = {
  /** The change mail written, the oldest one. */
  mailUid?: number;
  /** Its date in Prague (yyyy-MM-dd), for the PR branch. */
  date?: string;
  /** Filed in Odmítnuto: strangers, failed DKIM checks and incomplete mails. */
  rejected: number[];
  incomplete: number[];
  /** The known senders whose DKIM check failed. */
  knownDkim: string[];
  /** The other change mails, left unread for the next run. */
  remaining: number;
  /** One line per message, in uid order: dates, kinds and known senders only. */
  summary: string[];
};

function summaryLine(verdict: ChangeMailVerdict, picked: boolean): string {
  if (verdict.kind === "rejected") return `rejected (${verdict.reason}${verdict.known ? `: ${verdict.known}` : ""})`;
  if (verdict.kind === "incomplete") return `${stamp(verdict.date)}: incomplete (no subject or nothing readable)`;
  return `${stamp(verdict.date)}: change${picked ? "" : " (waits for the next run)"}`;
}

/**
 * Judges the unseen messages and writes the oldest change mail to `outDir`: `subject.txt`, `body.txt`,
 * `attachments/NN-<name>.<ext>` and `ignored.txt` (one extension per line). Moves nothing: the caller files the
 * messages with fileMessages().
 */
export async function fetchChangeMail(
  mailbox: Mailbox,
  outDir: string,
  { resolver }: { resolver?: DNSResolver } = {},
): Promise<ChangeMailOutcome> {
  const verdicts: { uid: number; verdict: ChangeMailVerdict }[] = [];
  for (const { uid, source } of await mailbox.unseen()) {
    verdicts.push({ uid, verdict: await judgeChangeMail(source, { resolver }) });
  }
  const changes = verdicts.filter((v) => v.verdict.kind === "change");
  const picked = changes[0];
  const outcome: ChangeMailOutcome = {
    rejected: verdicts.filter((v) => v.verdict.kind !== "change").map((v) => v.uid),
    incomplete: verdicts.filter((v) => v.verdict.kind === "incomplete").map((v) => v.uid),
    knownDkim: verdicts.flatMap(({ verdict }) => (verdict.kind === "rejected" && verdict.known ? [verdict.known] : [])),
    remaining: Math.max(changes.length - 1, 0),
    summary: verdicts.map((v) => summaryLine(v.verdict, v === picked)),
  };
  if (picked?.verdict.kind === "change") {
    const { date, subject, body, attachments, ignored } = picked.verdict;
    mkdirSync(join(outDir, "attachments"), { recursive: true });
    writeFileSync(join(outDir, "subject.txt"), subject);
    writeFileSync(join(outDir, "body.txt"), body);
    writeFileSync(join(outDir, "ignored.txt"), ignored.map((ext) => `${ext}\n`).join(""));
    attachments.forEach(({ name, content }, i) =>
      writeFileSync(
        join(outDir, "attachments", attachmentFile(i, name, READABLE_TYPES[extname(name).toLowerCase()])),
        content,
      ),
    );
    outcome.mailUid = picked.uid;
    outcome.date = format(inPrague(date), "yyyy-MM-dd");
  }
  return outcome;
}

const USAGE = "Usage: pnpm change-mail fetch --out <dir> | file --processed <uid,…> --rejected <uid,…>";

export function parseCommand(args: string[]): MailboxCommand {
  const { values, positionals } = parseCommandLine(args, MAILBOX_OPTIONS, USAGE);
  const [action, ...rest] = positionals;
  if (rest.length) throw new Error(`unexpected argument ${rest[0]}\n${USAGE}`);
  const command = mailboxCommand(action, values, USAGE);
  if (!command) throw new Error(USAGE);
  return command;
}

/** Runs `fetch` (the outcome as one JSON document on stdout) or `file`. */
export function execute(command: MailboxCommand): Promise<void> {
  return runMailboxCommand(command, (mailbox, out) => fetchChangeMail(mailbox, out));
}

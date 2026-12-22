// A mail handed on as files: reading the message of a known sender and writing it to a folder.

import { mkdirSync, writeFileSync } from "node:fs";
import { extname, join } from "node:path";
import type { DNSResolver } from "mailauth";
import { simpleParser } from "mailparser";
import { attachmentFile } from "./attachments";
import { judgeSender, type Senders, type SenderVerdict } from "./senders";
import { mailText } from "./text";

export type MailFile = { name: string; content: Buffer };

export type SenderMail =
  | {
      kind: "mail";
      date: Date;
      subject: string;
      /** The mail's new text (mailText()). */
      body: string;
      /** Every attachment, `""` as the name of one without a file name. */
      files: MailFile[];
    }
  | Extract<SenderVerdict, { kind: "rejected" }>;

/** The raw message of one of `senders`, parsed; rejected when its sender check fails (judgeSender()). */
export async function readSenderMail(
  raw: Buffer,
  senders: Senders,
  { resolver }: { resolver?: DNSResolver } = {},
): Promise<SenderMail> {
  const sender = await judgeSender(raw, senders, { resolver });
  if (sender.kind === "rejected") return sender;
  const mail = await simpleParser(raw);
  return {
    kind: "mail",
    date: mail.date ?? new Date(0),
    subject: (mail.subject ?? "").trim(),
    body: mailText(mail.text ?? ""),
    files: mail.attachments.map(({ filename = "", content }) => ({ name: filename, content })),
  };
}

/**
 * Writes a mail to `outDir`: `subject.txt`, `body.txt` and `attachments/NN-<name>.<ext>`, each attachment under the
 * extension `types` gives for its own.
 */
export function writeMail(
  outDir: string,
  { subject, body, attachments }: { subject: string; body: string; attachments: MailFile[] },
  types: Readonly<Record<string, string>>,
): void {
  mkdirSync(join(outDir, "attachments"), { recursive: true });
  writeFileSync(join(outDir, "subject.txt"), subject);
  writeFileSync(join(outDir, "body.txt"), body);
  attachments.forEach(({ name, content }, i) =>
    writeFileSync(join(outDir, "attachments", attachmentFile(i, name, types[extname(name).toLowerCase()])), content),
  );
}

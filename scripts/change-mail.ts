// pnpm change-mail: reads the change-request mailbox over IMAP for the content change workflow (only that workflow
// runs it). `fetch` judges the unseen messages (sender, DKIM, a subject and a text or a readable attachment), writes
// the oldest change mail's subject, text and attachments under <dir> and prints the outcome as one JSON document on
// stdout (diagnostics go to stderr); it moves nothing and marks nothing seen. A DOCX is written as the HTML made of
// it. `file` moves the messages to `Zpracováno` (processed) or `Odmítnuto` (rejected).
//
// Usage: pnpm --silent change-mail fetch --out <dir> | file --processed <uid,…> --rejected <uid,…>
// The login comes from IMAP_HOST, IMAP_USER and IMAP_PASSWORD.
import { runCommand } from "./lib/command";
import { execute, parseCommand } from "./lib/change-content/change-mail";

runCommand("change-mail", import.meta.url, parseCommand, execute);

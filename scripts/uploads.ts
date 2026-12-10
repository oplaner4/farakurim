// pnpm uploads: the uploaded files the site links, and the ones on the server nothing links. Read-only: it changes
// nothing, here or on the server. No skill uses it.
//
// `linked` prints every UPLOADS_PATH file the site links, one per line, sorted: the links in the content (also inside
// its texts), the service sheets' PDFs, every srcset width of the album photos and the redirects of public/.htaccess.
// `scripts/deploy.sh check-uploads` checks that each one is on the server.
// `linked` connects to nothing.
// `unused` prints the files on the server nothing links, with their sizes, then a total per folder. It reads the
// server's list with `scripts/deploy.sh list-uploads` (SSH access as for `pnpm release`), so it needs no local copy of
// the uploads. Nothing is deleted.
//
// Usage: pnpm uploads linked
//        pnpm uploads unused
import { runCommand } from "./lib/command";
import { execute, parseCommand } from "./lib/upload-links/command";

runCommand("uploads", import.meta.url, parseCommand, (command) => execute(command));

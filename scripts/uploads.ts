// pnpm uploads: the uploaded files the site links, and the staged ones nothing links. Read-only: it changes no file
// and connects to nothing. No skill uses it.
//
// `linked` prints every UPLOADS_PATH file the site links, one per line, sorted: the links in the content (also inside
// its texts), the service sheets' PDFs, every srcset width of the album photos and the redirects of public/.htaccess.
// `scripts/deploy.sh check-uploads` checks that each one is on the server.
// `unused` prints the files of the staging folder nothing links, with their sizes, then a total per folder. Run
// `pnpm pull-uploads` first, so the folder mirrors the server's. Nothing is deleted.
//
// Usage: pnpm uploads linked
//        pnpm uploads unused
import { runCommand } from "./lib/command";
import { execute, parseCommand } from "./lib/upload-links/command";

runCommand("uploads", import.meta.url, parseCommand, (command) => execute(command));

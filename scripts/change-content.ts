// pnpm change-content: moves an edited copy of a content file into the checkout, for the agent that answers a
// content change mail (parish-change-content skill). The agent edits a copy outside the checkout; `put` checks it
// and writes it only when it may.
//
// Usage: pnpm change-content get <file> <folder>
//        pnpm change-content put <file> <copy> [--check]
// <file> is a name under src/content/ (parish-council.json) or that path, and must be one a change may touch.
// get copies it to <folder>/<name>, an existing folder outside the checkout (links followed). put checks the copy with the file's schema, refuses one that changes what is
// frozen (the Petrklíč issues, the gallery beyond album titles) or nothing, and prints what changed; --check stops
// there. Otherwise it writes and formats the file, runs its content tests and refuses a copy that makes the site
// link an uploaded file it did not link before. A failure puts the content back as it was.
import { runCommand } from "./lib/command";
import { execute, parseCommand } from "./lib/change-content/command";

runCommand("change-content", import.meta.url, parseCommand, (command) => execute(command));

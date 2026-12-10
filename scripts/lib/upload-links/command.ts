// Reads an uploads command line and runs it: list the uploads the site links, or the ones on the server nothing links.

import { execFileSync } from "node:child_process";
import { join } from "node:path";
import { parseCommandLine } from "../command";
import { ROOT } from "../content-files";
import { linkedUploads } from "./linked";
import { byFolder, formatSize, parseServerList, unusedFiles } from "./unused";

const USAGE = `Usage: pnpm uploads linked
       pnpm uploads unused`;

export type Command = { action: "linked" | "unused" };

export function parseCommand(args: string[]): Command {
  const { positionals } = parseCommandLine(args, {}, USAGE);
  const [action, ...rest] = positionals;
  if ((action !== "linked" && action !== "unused") || rest.length > 0) throw new Error(USAGE);
  return { action };
}

/**
 * The server's uploads, "<size> <path>" per line, from `scripts/deploy.sh list-uploads` (the one script that reaches
 * the server); its errors go to stderr, and a failure throws.
 */
export const listServerUploads = (root: string) =>
  execFileSync(join(root, "scripts/deploy.sh"), ["list-uploads"], {
    cwd: root,
    encoding: "utf8",
    maxBuffer: 64 * 1024 * 1024,
    stdio: ["ignore", "pipe", "inherit"],
  });

/** Prints the lines of the command; `root` is the repo, `listServer` gives the server's list (a stub in the tests). */
export async function execute(
  command: Command,
  root = ROOT,
  listServer: (root: string) => string = listServerUploads,
  print: (line: string) => void = console.log,
): Promise<void> {
  const linked = await linkedUploads(root);
  if (command.action === "linked") {
    linked.forEach((link) => print(link));
    return;
  }
  const onServer = parseServerList(listServer(root));
  if (onServer.length === 0) throw new Error("the server listed no uploads: nothing to compare");
  const unused = unusedFiles(onServer, linked);
  for (const { link, bytes } of unused) print(`${link}  ${formatSize(bytes)}`);
  if (unused.length > 0) print("");
  for (const { folder, count, bytes } of byFolder(unused))
    print(`${folder}/  ${count} ${count === 1 ? "file" : "files"}  ${formatSize(bytes)}`);
  const total = (files: { bytes: number }[]) => formatSize(files.reduce((sum, f) => sum + f.bytes, 0));
  print(
    `Unused: ${unused.length} of ${onServer.length} files on the server, ${total(unused)} of ${total(onServer)}. ` +
      "Nothing was deleted.",
  );
}

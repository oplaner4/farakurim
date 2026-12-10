// Reads an uploads command line and runs it: list the uploads the site links, or the staged ones nothing links.

import { existsSync } from "node:fs";
import { parseCommandLine } from "../command";
import { ROOT } from "../content-files";
import { defaultUploadsEnv, UPLOADS_DIR } from "../uploads";
import { linkedUploads } from "./linked";
import { byFolder, formatSize, stagedFiles, unusedFiles } from "./unused";

const USAGE = `Usage: pnpm uploads linked
       pnpm uploads unused`;

export type Command = { action: "linked" | "unused" };

export function parseCommand(args: string[]): Command {
  const { positionals } = parseCommandLine(args, {}, USAGE);
  const [action, ...rest] = positionals;
  if ((action !== "linked" && action !== "unused") || rest.length > 0) throw new Error(USAGE);
  return { action };
}

/** Prints the lines of the command; `root` is the repo, `uploadsDir` its staging folder (temp folders in the tests). */
export async function execute(
  command: Command,
  root = ROOT,
  uploadsDir = defaultUploadsEnv().uploadsDir,
  print: (line: string) => void = console.log,
): Promise<void> {
  const linked = await linkedUploads(root);
  if (command.action === "linked") {
    linked.forEach((link) => print(link));
    return;
  }
  if (!existsSync(uploadsDir)) throw new Error(`${UPLOADS_DIR} is missing: run pnpm pull-uploads first`);
  const staged = stagedFiles(uploadsDir);
  const unused = unusedFiles(staged, linked);
  for (const { link, bytes } of unused) print(`${link}  ${formatSize(bytes)}`);
  if (unused.length > 0) print("");
  for (const { folder, count, bytes } of byFolder(unused))
    print(`${folder}/  ${count} ${count === 1 ? "file" : "files"}  ${formatSize(bytes)}`);
  const total = (files: { bytes: number }[]) => formatSize(files.reduce((sum, f) => sum + f.bytes, 0));
  print(
    `Unused: ${unused.length} of ${staged.length} files in ${UPLOADS_DIR}, ${total(unused)} of ${total(staged)}. ` +
      "Nothing was deleted; the server may hold files that pnpm pull-uploads has not downloaded yet.",
  );
}

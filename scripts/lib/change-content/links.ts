// The uploaded-files rule of a change mail: it may not link a file the site did not link before (the file would not
// be on the server).

import { execFileSync } from "node:child_process";
import { join } from "node:path";
import { errorMessage } from "../command";

/**
 * The uploads the site in `cwd` links, from a process of its own (`pnpm uploads linked`), so a second call after a
 * content file changed reads the files again (Node caches imported modules); throws with the loaders' message when a
 * file breaks its schema. Started with Node and tsx itself, so no shell is needed.
 */
export const linkedUploadsOf = (cwd: string): string[] => {
  try {
    const stdout = execFileSync(
      process.execPath,
      [join(cwd, "node_modules/tsx/dist/cli.mjs"), join(cwd, "scripts/uploads.ts"), "linked"],
      { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], maxBuffer: 64 * 1024 * 1024 },
    );
    return stdout.split("\n").filter(Boolean);
  } catch (error) {
    const stderr = (error as { stderr?: string }).stderr?.trim();
    throw new Error(stderr ? stderr.replace(/^uploads: /, "") : errorMessage(error));
  }
};

/** The links of `after` that `before` lacks, sorted. */
export const addedLinks = (before: string[], after: string[]): string[] => {
  const known = new Set(before);
  return after.filter((link) => !known.has(link)).sort();
};

/** Why the content in `cwd` may not stand against the links `before`: a file its schema refuses, or a new link. */
export function linksProblem(
  cwd: string,
  before: string[],
  links: (cwd: string) => string[] = linkedUploadsOf,
): string | undefined {
  let after: string[];
  try {
    after = links(cwd);
  } catch (error) {
    return `the content does not load: ${errorMessage(error)}`;
  }
  const added = addedLinks(before, after);
  return added.length > 0 ? `links ${added.join(", ")}, which the site does not link yet` : undefined;
}

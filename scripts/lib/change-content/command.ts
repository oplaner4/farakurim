// pnpm change-content: moves an edited copy of a content file into the checkout. The agent that edits the copy has no
// write access to the checkout, so `put` is the gate (`get` refuses to write into it): it writes only a file of CHANGE_FILES, only a copy its schema
// accepts, and takes the change back when the tests fail or the site would link a file it does not link yet.

import { copyFileSync, existsSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import { isAbsolute, join, relative } from "node:path";
import { isDeepStrictEqual } from "node:util";
import type * as z from "zod";
import { parseCommandLine, readJsonRecord } from "../command";
import { formatAndTest, formatFiles, ROOT, withContentRestore } from "../content-files";
import { changedLine } from "../changes";
import { next, refusal } from "../output";
import { UPLOADS_DIR } from "../uploads";
import { CHANGE_FILES, type ChangeFile } from "./files";
import { frozenProblem, frozenSteps } from "./frozen";
import { changedPaths } from "./paths";
import { linkedUploadsOf, linksProblem } from "./links";

export type ChangeContentCommand =
  { action: "get"; file: string; folder: string } | { action: "put"; file: string; copy: string; check: boolean };

/** What `execute` works with, so a test needs no real checkout or test run. */
export type Deps = {
  /** The checkout. */
  root: string;
  /** The uploads the site in `cwd` links. */
  links: (cwd: string) => string[];
  /** Runs the content `tests` after `file` (absolute) was written. */
  test: (file: string, tests: string[]) => void | Promise<void>;
};

const USAGE = `Usage: pnpm change-content get <file> <folder>
       pnpm change-content put <file> <copy> [--check]`;

/** Reads the command line `args`; an unknown option throws with the usage, so a typo of --check never writes. */
export function parseCommand(args: string[]): ChangeContentCommand {
  const { positionals, values } = parseCommandLine(args, { check: { type: "boolean" } }, USAGE);
  const [action, file, path] = positionals;
  if (positionals.length !== 3 || !file || !path) throw new Error(USAGE);
  if (action === "get" && values.check === undefined) return { action, file, folder: path };
  if (action === "put") return { action, file, copy: path, check: values.check ?? false };
  throw new Error(USAGE);
}

const PREFIX = "src/content/";

/** The name of `file` ("parish-council.json" or "src/content/parish-council.json") and its entry; refuses the rest. */
function changeEntry(file: string): { name: string; entry: ChangeFile } {
  const name = file.startsWith(PREFIX) ? file.slice(PREFIX.length) : file;
  if (!Object.hasOwn(CHANGE_FILES, name)) {
    throw refusal(
      `${file} is not a file a change may touch`,
      next(`change only one of these files: ${Object.keys(CHANGE_FILES).join(", ")}`),
    );
  }
  const entry = CHANGE_FILES[name];
  if (entry.command) throw refusal(`${name} is changed with ${entry.command}`, next(`follow ${entry.skill}`));
  return { name, entry };
}

/** Why `copy` does not stand against the schema: one `<path>: <message>` line per issue. */
function schemaProblems(schema: z.ZodType, copy: unknown): string[] {
  const parsed = schema.safeParse(copy);
  return parsed.success
    ? []
    : parsed.error.issues.map((issue) => `${issue.path.join(".") || "(file)"}: ${issue.message}`);
}

/** Whether `path` (an existing one, its links followed) lies in the checkout `root`. */
function inCheckout(root: string, path: string): boolean {
  const rel = relative(realpathSync(root), realpathSync(path));
  return !rel.startsWith("..") && !isAbsolute(rel);
}

/**
 * Refuses a `get` into the checkout: only `put` writes there. The folder and a copy already in it are judged with
 * their links followed, so neither leads into it.
 */
function refuseInCheckout(root: string, folder: string, target: string): void {
  if (!existsSync(folder)) throw refusal(`${folder} does not exist: give an existing folder outside the checkout`);
  if (inCheckout(root, folder) || (existsSync(target) && inCheckout(root, target))) {
    throw refusal(`${folder} is inside the checkout: give a folder outside it`);
  }
}

const DEFAULT_DEPS: Deps = { root: ROOT, links: linkedUploadsOf, test: (file, tests) => formatAndTest([file], tests) };

/** Copies the checkout's file to the folder (`get`), or checks the copy and writes it over the file (`put`). */
export async function execute(command: ChangeContentCommand, deps: Deps = DEFAULT_DEPS) {
  const { name, entry } = changeEntry(command.file);
  const path = join(deps.root, PREFIX, name);
  if (command.action === "get") {
    const target = join(command.folder, name);
    refuseInCheckout(deps.root, command.folder, target);
    copyFileSync(path, target);
    console.log(`Copied ${name} to ${target}`);
    return;
  }
  const copy = readJsonRecord(command.copy);
  const problems = schemaProblems(entry.schema, copy);
  if (problems.length > 0) throw refusal(`${name} is not valid`, ...problems, next("fix the copy at these paths"));
  const before: unknown = JSON.parse(readFileSync(path, "utf8"));
  const frozen = frozenProblem(name, before, copy);
  if (frozen) throw refusal(`${name} is refused: ${frozen}`, ...frozenSteps(frozen).map(next));
  if (isDeepStrictEqual(before, copy)) {
    throw refusal(`Nothing changed in ${name}`, next("edit the copy, unless the file already says what was asked"));
  }
  console.log(changedLine(changedPaths(before, copy)));
  if (command.check) return;
  const dirs = { content: join(deps.root, "src/content"), uploads: join(deps.root, UPLOADS_DIR) };
  await withContentRestore(async () => {
    const linked = deps.links(deps.root);
    writeFileSync(path, `${JSON.stringify(copy, null, 2)}\n`);
    await formatFiles([path]);
    if (entry.tests.length > 0) await deps.test(path, entry.tests);
    const problem = linksProblem(deps.root, linked, deps.links);
    if (problem)
      throw refusal(
        `${name} ${problem}`,
        next("link only files the site already links: a content change adds no file"),
      );
  }, dirs)(undefined);
  console.log(`Updated ${name}`);
}

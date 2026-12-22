// Applies the change the agent made to the content (a `git diff --binary` patch) to a fresh checkout, only when it
// touches nothing but the content files of its kind: a patch from a workspace the agent touched never reaches a script,
// a workflow or a hook. An events PR's change to the venue list may only add venues and aliases. A change PR may only
// edit the files a change mail may change: it creates and deletes none, links no new uploaded file, and leaves their
// frozen parts alone (in the venue list it may also rename and move a venue, never remove one).

import { existsSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { venueFileSchema } from "@/lib/venues/schema";
import { CHANGE_FILES } from "../change-content/files";
import { frozenProblem } from "../change-content/frozen";
import { linkedUploadsOf, linksProblem } from "../change-content/links";
import type { Kind } from "../content-release/plan";
import { errorMessage } from "../command";
import { git } from "../git";
import { venueListChangeProblem } from "../venues/changes";

const VENUES = "src/content/venues.json";
const CONTENT = "src/content/";

const escaped = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** The files a content PR of each kind may change. */
export const CONTENT_FILES = {
  // Not the regular schedule nor the parish's contacts and bank account: a sheet never changes them.
  sheet: {
    pattern: /^src\/content\/(?!(masses|parish)\.json$)[^/]+\.json$/,
    name: "src/content/*.json (masses.json and parish.json excepted)",
  },
  events: {
    pattern: /^src\/content\/(news\/\d{4}\/\d{2}|venues)\.json$/,
    name: "the news month files and the venue list",
  },
  change: {
    pattern: new RegExp(`^src/content/(${Object.keys(CHANGE_FILES).map(escaped).join("|")})$`),
    name: "the content files a change may touch",
  },
} as const satisfies Record<Kind, { pattern: RegExp; name: string }>;

/** Whether the patch file holds a change: missing or empty is none. */
export const hasChange = (patch: string) => existsSync(patch) && statSync(patch).size > 0;

/** The venues of the venue list at HEAD in `cwd` (none when it has no list), and as the checkout holds it now. */
const venuesAtHead = (cwd: string) => {
  const text = git(cwd, "ls-tree", "--name-only", "HEAD", VENUES).trim() ? git(cwd, "show", `HEAD:${VENUES}`) : "";
  return text ? venueFileSchema.parse(JSON.parse(text)).venues : [];
};

/** Why the venue list in `cwd` is more than the one at HEAD with venues and aliases added, if it is. */
function venueProblem(cwd: string, before: ReturnType<typeof venuesAtHead>): string | undefined {
  const file = join(cwd, VENUES);
  if (!existsSync(file)) return "it removes the venue list";
  const parsed = venueFileSchema.safeParse(JSON.parse(readFileSync(file, "utf8")));
  if (!parsed.success)
    return `the venue list breaks its rules: ${parsed.error.issues.map((i) => i.message).join("; ")}`;
  return venueListChangeProblem(before, parsed.data.venues);
}

/** Why the change files `paths` in `cwd` may not stand against HEAD: a frozen part changed, if so. */
function frozenPartProblem(cwd: string, paths: string[]): string | undefined {
  for (const path of paths) {
    const before: unknown = JSON.parse(git(cwd, "show", `HEAD:${path}`));
    const after: unknown = JSON.parse(readFileSync(join(cwd, path), "utf8"));
    const problem = frozenProblem(path.slice(CONTENT.length), before, after);
    if (problem) return problem;
  }
  return undefined;
}

/**
 * Applies a change PR's checked `patch` (`paths`) in `cwd`, then reverses it and throws when the content no longer
 * loads, links an uploaded file it did not link before (`links`), or changes a frozen part of a file.
 */
function applyChange(cwd: string, patch: string, paths: string[], links: (cwd: string) => string[]) {
  const before = links(cwd);
  git(cwd, "apply", patch);
  // The links rule first: it loads every content file, so a file that is not JSON is named there.
  let problem = linksProblem(cwd, before, links);
  try {
    problem ??= frozenPartProblem(cwd, paths);
  } catch (error) {
    problem = `a file is not JSON (${errorMessage(error)})`;
  }
  if (problem) {
    git(cwd, "apply", "--reverse", patch);
    throw new Error(`The change is refused (${problem}): not applied.`);
  }
}

/**
 * Applies `patch` to the checkout `cwd` after checking that every path it touches is a content file of `kind` and that
 * it makes no symlink, and, when it touches the venue list, that it only adds venues and aliases. A change PR's patch
 * may also create or delete no file, and is reversed when it breaks a rule of `applyChange` (with `links`, the
 * uploads the site links). Throws, leaving the checkout as it was, otherwise.
 */
export function applyContentPatch(
  cwd: string,
  kind: Kind,
  patch: string,
  links: (cwd: string) => string[] = linkedUploadsOf,
) {
  const { pattern, name } = CONTENT_FILES[kind];
  // --numstat lists each path once, a rename or a copy by its new path only: --summary names those, and the source
  // of either could be any file, so a rename or a copy is refused outright (no content run renames or copies a file).
  const paths = git(cwd, "apply", "--numstat", patch)
    .split("\n")
    .filter(Boolean)
    .map((line) => line.split("\t").slice(2).join("\t"));
  const summary = git(cwd, "apply", "--summary", patch);
  const symlink = / mode 120000/.test(summary);
  const renamesOrCopies = /^ (rename|copy) /m.test(summary);
  // A change PR only edits the text of files that exist: it creates, deletes and re-modes none.
  const notAnEdit = kind === "change" && /^ (create mode|delete mode|mode change) /m.test(summary);
  if (paths.length === 0 || symlink || renamesOrCopies || notAnEdit || paths.some((path) => !pattern.test(path))) {
    throw new Error(`The change touches more than ${name}: not applied.`);
  }
  if (kind === "change") return applyChange(cwd, patch, paths, links);
  const venues = paths.includes(VENUES) ? venuesAtHead(cwd) : undefined;
  git(cwd, "apply", patch);
  if (!venues) return;
  let problem: string | undefined;
  try {
    problem = venueProblem(cwd, venues);
  } catch (error) {
    problem = `the venue list is not JSON (${error instanceof Error ? error.message : error})`;
  }
  if (problem) {
    git(cwd, "apply", "--reverse", patch);
    throw new Error(`The change to the venue list does more than add venues and aliases (${problem}): not applied.`);
  }
}

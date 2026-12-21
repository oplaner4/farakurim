// pnpm content-fix: the steps of the content-fix workflow, which fixes a content PR (service sheet, events, content
// change) from a `/fix` comment on it. Only that workflow runs it. The subcommands that read the GitHub API take the
// repository and the token from GITHUB_REPOSITORY and GH_TOKEN.
//
// `next` prints `{ open, kind, head, branch, comment, remaining }` for the PR: `kind` is `sheet`, `events` or `change`
// (null for another branch or a fork), `comment` the id of the oldest request no reply answers yet (null for none) and
// `remaining` the requests after it. Only a commenter with write access asks. For a request it writes
// `<dir>/comment.md` (the comment). `artifacts` prints `<run id> <name>` for each artifact of the PR's commits, oldest first, and fails on an
// expired one. `apply` copies the downloaded artifacts (each in `<dir>/<name>/`) into uploads/, checked as
// `content-release apply` does, in the order of `--order <file>` (the saved output of `artifacts`), so the newest file
// of a path wins; it reads no API. `check-log` writes the failed steps of the commit's `check` run to a file and prints
// `failed`, or prints `ok` and writes nothing.
//
// Usage: pnpm content-fix next --pr <n> --out <dir>
//        pnpm content-fix artifacts --pr <n> --kind <sheet|events|change>
//        pnpm content-fix apply --pr <n> --kind <sheet|events|change> --order <file> <dir>
//        pnpm content-fix check-log --sha <sha> --out <file>
import { runCommand } from "./lib/command";
import { execute, parseCommand } from "./lib/content-fix/command";

runCommand("content-fix", import.meta.url, parseCommand, execute);

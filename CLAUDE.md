@AGENTS.md
@docs/conventions.md

# CLAUDE.md

New website of **Římskokatolická farnost Kuřim** (farakurim.cz). The project conventions (language, stack, static
export, commits, the check before a commit) are imported above from `docs/conventions.md`. `README.md` describes the
rest: the requirements, the commands, the layout and the content workflow, and `docs/deployment.md` how deployment
works. **Read the README first.** This file holds only what an agent must follow on top of them. The design spec is
`design/DESIGN.md` (the shared lightbox is §21, the header and footer §20, nav groups in `navGroups`).

## Working rules

- Check a library with context7 before you use it, and check
  `node_modules/next/dist/docs/01-app/02-guides/static-exports.md` before you use a Next feature.
- Never commit `.env.local` or the secrets in it.
- Keep the Matomo tracker (`MatomoTracker`) cookieless, and update the privacy page when the site starts loading a
  new third-party service.

## Done means checked

Never call work done before the full check and the browser check in `docs/conventions.md` pass. A content-only
change (`src/content/` through the content skills) needs no browser check: its tests check the data. A change only
under `scripts/` takes the shorter check `docs/conventions.md` gives for it.

## Git and commits

Use the `commit` skill (`.claude/skills/commit/SKILL.md`); never bypass the commitlint hook with `--no-verify`.

## Managing content

Use the content skills listed in [README.md § Content](README.md#content). While running them, talk to the user in
English (questions, confirmations, summaries, reports); only the site content you would add or change, or changed
(field values, labels, announcements, quoted source text), is shown in Czech, as it is or will be published.

## Deployment

`pnpm release` (`scripts/release.sh`) releases (how it works: `docs/deployment.md`), and the `parish-release` skill
says how an agent runs it. What an agent must never get wrong:

- Pushing a release tag `vX.Y.Z` **publishes the site** (GitHub Actions deploys it; pushes to `main` are only a
  backup), and so do `pnpm release --yes` (it pushes the tag), `pnpm release --local --yes`, `scripts/deploy.sh out`
  and `scripts/deploy.sh uploads`: ask the user for an explicit yes before any of them. Preview with `pnpm release`,
  and run `pnpm release --yes` only after that yes.
- **Never connect to the server yourself**: no `ssh`, `scp`, `sftp`, `rsync` or any other command against it, not
  even to read. Only the scripts reach it (`pnpm release`, `pnpm pull-uploads`, `pnpm uploads unused`,
  `scripts/deploy.sh`), as they know which folders to leave alone and never overwrite or delete what lives only there.
  There is nothing to check by hand either: the release checks the linked uploads and verifies the live site. When
  something on the server needs changing, propose a change to `scripts/deploy.sh` or ask the user.
- **Any change to `scripts/deploy.sh` is critical: show the user the diff and get an explicit yes before you make
  it.** It is the one place that knows the SSH target, the web root, the rsync flags, the server-only folders and the
  verify checks (used by `pnpm release` and the deploy workflow), and the next release runs it with `--delete`
  against the server. A wrong line there can delete what lives only on the server.

## Rules

Topic rules live in `.claude/rules/` and load when you work on matching files:

| Rule                  | Covers                                                                     |
| --------------------- | -------------------------------------------------------------------------- |
| `styling.md`          | Design tokens, breakpoints, custom utilities, colours, font                |
| `accessibility.md`    | Headings, labels, touch targets, reduced motion                            |
| `content-and-time.md` | Mock content boundary, Prague dates, build time vs. `useNow`, Czech output |
| `design-check.md`     | Comparing the build with the mockups                                       |
| `hooks.md`            | `use` prefix only for hooks, one `use-<name>.ts` file per hook             |
| `links.md`            | External links open in a new tab (`src/lib/shared/links.ts` helpers)       |
| `structure.md`        | Where code goes: components, hooks, `lib` and content types by domain      |
| `tests.md`            | Tests never depend on what the real content says today                     |

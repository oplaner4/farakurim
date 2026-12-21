# Content changes by e-mail: design

Status: draft, checked against the code on 2026-12-21 (the conversion of the hand-edited content to JSON it waited
for is done: `2026-12-20-hand-edited-content-json-design.md`). A change to the site's texts e-mailed to a new mailbox
becomes a `content-change/*` PR; the maintainer's squash merge releases it through the content release. Plan:
`docs/superpowers/plans/2026-12-21-content-changes-email-pipeline.md`.
Date: 2026-12-20.

## Intent

Events and service sheets reach the site by e-mail already (`docs/content-pipelines.md`). Everything else in
`src/content/` (the council's members and meeting reports, the groups, the camp, religious education, the links, the
schedule exceptions, …) changes only when the maintainer edits it at a computer. The goal is the events pipeline's
shape for those texts: an accepted sender writes what should change and how, and a pull request with the change is
waiting for review.

**Why:** other people of the parish know when these texts are out of date, and today each correction waits for the
maintainer. The pipeline turns it into a short review of a diff.

## Goals

- An accepted sender e-mails a request: the **subject** says what should change, the **body** how. Each mail with a
  change becomes one PR.
- Attachments are a **source** of the change, never files of the site: the agent reads them (minutes as a DOCX, a
  list as a PDF, a photo of a notice) and writes their content into the text.
- The checks that guard the content today (the loaders' tests in `src/content/loaders/*.test.ts`, the type check,
  `check.yml`) guard these PRs too, and the maintainer reviews every diff before it is published.
- The maintainer learns of every accepted sender's mail that produced nothing through a failed run, as in the events
  pipeline.

## Non-goals

- **No events and no service sheets**: `src/content/news/` and `src/content/service-sheets.json` keep their own
  pipelines and skills. A request about them is refused, naming the right way.
- **No files**: nothing from a mail is staged in `uploads/`, so no new Petrklíč issue, album, poster, photo or form. A
  request that needs the attachment itself on the site ("publish the attached form") is refused.
- **No Petrklíč issue records**: an issue's year, number and note make its id, and the id is its uploaded folder, so
  correcting one moves files (`parish-correct-petrklic`). The Petrklíč texts and the editorial board in the same file
  are in scope.
- **No venues** in the first version: `venues.json` changes when an event needs a venue (the events pipeline adds
  it), and every service, Kontakty and the calendar refer to it.
- **No `site.ts` and no `masses.ts`**: the navigation and site-wide data, and the regular mass schedule. They are
  TypeScript, change rarely and a wrong edit shows on every page.
- **No e-mail is sent**, to the senders or anyone else (a reply to the sender is a possible later version; it needs
  SMTP from the mailbox, which is not checked yet).
- No continuing of one request over several mails: an unclear request becomes a draft PR with a question for the
  maintainer, or is refused, and the sender is told by the maintainer.

## Anti-goals (a failure even if it works)

- A published fact that neither the mail nor its attachments state.
- A change wider than the request: a rewritten page for a corrected phone number.
- Something from an attachment published that the request did not ask for (minutes hold names and private matters;
  only what the existing reports publish in kind is published).
- A change to a type, a schema or a test, so that a wrong record passes.
- Markup or a link in a text that makes the page run a script.
- A red run for every spam message.

## Scope of the change

The agent may change only the JSON files of one list, `CHANGE_FILES` (`scripts/lib/change-content/files.ts`): each
file with its schema and the English name of what it holds (for the skill, the commit message and the PR body).

| In scope                                                                                           | Holds                                             |
| -------------------------------------------------------------------------------------------------- | ------------------------------------------------- |
| `parish-council.json`, `native-priests.json`, `synod.json`                                         | the council and its meeting reports, the priests  |
| `activities.json`, `groups.json`, `religious-education.json`                                       | the groups and their pages, religious education   |
| `camp.json`, `nativity.json`                                                                       | the camp, the nativity exhibition                 |
| `support.json`, `support-archive.json`                                                             | the support pages                                 |
| `web-links.json`, `chronicle.json`                                                                 | Odkazy, the chronicle                             |
| `schedule-exceptions.json`                                                                         | the schedule exceptions (through their command)   |
| `petrklic.json` (`texts` and `editorial` only), `gallery.json` (the albums' titles and texts only) | what the uploaded-files rule below leaves to them |

Never: `service-sheets.json`, `venues.json`, `news/`, any `.ts` file (the loaders, the types, the tests, `site.ts`,
`masses.ts`), and anything outside `src/content/`. A test lists every `src/content/*.json` as in scope or as left
out, so a new content file fails it until someone decides.

Because JSON holds no code, the publish job runs `main`'s own loaders on the changed files before it pushes. Three
rules are checked there, by script:

- **The schemas pass**: every content module loads (a file that breaks its schema throws, naming the field).
- **The uploaded files the site links do not grow**: `linkedUploads()` (`scripts/lib/upload-links/linked.ts`) of the
  whole site after the change is a subset of the one before. It is taken from what the loaders export, not from the
  JSON text: the loaders build addresses from a photo count (`groups.json`), a name (`nativity.json`, `camp.json`) or
  an id (`petrklic.json`), which no rule on the stored values would see. Linking a file the site links already is
  allowed; a link to anything else is refused.
- **HTML texts and link fields hold only what is allowed** ("HTML texts and links" below): part of the schemas, so
  the first rule checks them.

## Decisions

### Senders and the mailbox

- A **new mailbox** for change requests, `zmeny@` on the parish's domain (the secret `IMAP_USER` of the new
  environment; no code holds the address), folders `Zpracováno` and `Odmítnuto`, created by the script as for the other two.
- A **list of its own**, `CHANGE_SENDERS` in `scripts/lib/mail/senders.ts`: the shared senders at first; the
  maintainer adds the others. A sender of events is not a sender of changes by that alone, nor the other way round.
- The judgment of the sender (one From address, a passing DKIM signature of its provider) is the shared one.

### Which mail is accepted

Judged by script before the agent (`pnpm change-mail fetch`), as in the events pipeline:

- A stranger: filed in `Odmítnuto`, green run, nothing logged. A known sender failing DKIM: filed, **red** run.
- An accepted mail needs a subject and a body (after the quoted reply and the signature are left out), or a subject
  and a readable attachment. Otherwise it is refused (red run).
- Attachments handed to the agent: PDF, DOCX, PNG, JPG, WebP. A DOCX is converted to an HTML file by the script with
  `mammoth` (the sheet pipeline's library, installed already; no LibreOffice in this workflow), so the agent reads no
  Office file itself. Other types are ignored and counted in the report.
- The attachments live only in the job's scratch folder. They are **not** uploaded as an artifact: the repository is
  public and an attachment may hold more than what is published.

### The agent's run

- A new skill, `parish-change-content`, with an "Unattended run" section, used by the workflow and usable locally.
  It lists the files in scope and what each holds (from `CHANGE_FILES`, checked by a test), and what is refused.
- The agent's file tools cannot write in the checkout (`.github/actions/agent`), so one command moves a file there
  and back:
  - `pnpm change-content get <file> <scratch folder>` copies the checkout's file into the scratch folder. The agent
    then edits the copy with its Edit tool: a narrow edit, never the whole file written again.
  - `pnpm change-content put <file> <scratch copy>` (with `--check` first) copies it over the checkout's file only
    when `<file>` is in `CHANGE_FILES` and the copy passes its schema; it formats the file with Prettier, runs the
    file's content tests and the uploaded-files rule, and puts the content back as it was when one fails
    (`withContentRestore`). `--check` prints what would change, by JSON path.
- **Schedule exceptions** go through `pnpm add-exception` (the commands of `parish-manage-exceptions`), never `put`:
  the command holds their rules (a day no sheet covers, the regular schedule). The skill gets a section for runs
  nobody answers, as `parish-manage-venues` has.
- One mail may ask for several changes; they go into one PR, each listed in the report.
- The agent refuses, with a reason in the report: a request about events, service sheets, venues or a Petrklíč issue,
  about a file out of scope, one that needs a file on the site, and one it cannot place (no record or page matches).
  It asks a **blocking question** (a draft PR) when the request is clear but a fact is missing or two readings are
  possible.
- Tier `full`, as the other mail runs.

### The report and the guard

- The JSON report (`report.json`, the structured reports' shape) lists per change: the file, the record or section,
  a one-line summary, its origin (mail text or which attachment), and questions; plus the refusals and the ignored
  attachments.
- `pnpm content-pr` gets the kind `change`: `apply` applies the patch only if it touches nothing but the files of
  `CHANGE_FILES`, makes no file and removes none, and the three rules of "Scope of the change" hold after it. The
  files the patch changes and the files the report names must be the same set, both ways: a changed file with no
  entry is refused, and so is an entry whose file did not change.
- The commit message, which is the PR's title, is the script's, from the files changed and their names in
  `CHANGE_FILES`, never the agent's words: `fix(content): update the parish council` (two files joined by "and",
  more as their number). A fix run's message is the fix runs' own.
- The publish job is the events one's shape: a fresh checkout, the App key, no id-token.
- The PR: branch `content-change/<date>`, one per mail, locked, labelled `content-change`, a draft when a blocking
  question is open. Its body is rendered from the report, quoting only what is published.
- No `content-uploads-<sha>` artifact exists for this kind; `content-report-<sha>` is kept as for the others.

### HTML texts and links

Anything can arrive by mail, and the agent reads it: a mail or an attachment may hold markup, or text written to make
the agent add some. That the agent would leave it out is likely, not certain, so a script decides, not the agent.

- One shared check, `htmlSchema` in a file of its own (`src/lib/shared/html.ts`), used by the schemas of the HTML
  texts of the files in scope, which today are the council's meeting reports and the native priests' biographies
  (`html` in `src/lib/parish/schema.ts`; no other file in scope holds markup). It reads the text with an HTML parser
  (a library, never text patterns: `cheerio` is installed already, and its default parser reads HTML as a browser
  does; the plan confirms it fits with its current documentation, or names another) and **refuses** a text that holds
  a tag, an attribute or a comment outside the allowed ones, naming it ("tag <script> is not allowed"). It never
  cleans a text: a silent clean-up would publish something other than what the reviewer saw in the diff.
- Allowed tags: `p`, `ul`, `ol`, `li`, `a`, `strong`, `em`, `br` (those texts use `p`, `ul`, `li` and `a` today). No
  attribute but `href` on `a`, and an `href` that is an `https://` address, an uploaded file or a site page (a path
  from `/`).
- **No sanitizer library** (DOMPurify, sanitize-html): those clean a text, and this check must refuse. The parser
  only reads the text into elements; the allowed list and the refusal are ours, with tests.
- **Link fields**: a field of a file in scope that a page renders as a link's address accepts only an `https://`
  address, or where the page needs it a site path or an uploaded file. Most do already (`z.url({ protocol })`, the
  Zonerama patterns); the plan goes through the schemas of the files in scope and closes what is open (known: the
  camp's `next.href` is any text).
- The check stays out of the browser's JavaScript: a client component reaches the venue loader and its schema
  through `masses.ts`, so `html.ts` is imported by no schema a client component reaches (not by
  `lib/shared/schema.ts`, which they share), and the parser moves from `devDependencies` to `dependencies`, as the
  build runs it.
- As it is in the schema, the check runs wherever the file is loaded: the tests, the build, `put`, and the publish
  job before it pushes.
- The events and the service sheets also render HTML strings (`EventDetail`, `ServiceSheetPanel`), their text
  arrives by mail already, and their schemas do not check it (`body` and `html` are plain text rules). That is out of
  this work: a change of its own, with those texts' own tag lists, using the same `htmlSchema`.

### After the PR

- **`/fix` comments** work on a `content-change/*` PR: a comment may correct a change the PR holds, within the same
  scope and guard, or answer a question. The fix run has no attachments (they were not kept): a fix that needs the
  source again means a new mail.
- **Content release**: the merge releases as for the other kinds. This kind has no uploads folder and no artifact of
  files; the release's check of the uploaded-file links a PR adds holds for it too, so a commit pushed to the branch
  by hand that links a new file stops the release.
- **Calendar**: a PR that changes `schedule-exceptions.json` carries the Bohoslužby calendar sync preview's lines
  that need a person in its body, as events PRs carry those of Události.

### Starting the workflow

- `.github/workflows/content-change.yml` (shown as "Content change"), started by the hosting's cron (`cron-scripts/<name>/content-change.php`,
  beside `events.php` in both folders) or by hand; it takes the oldest unread mail and chains up to 5 runs per start,
  as the events workflow does.
- A new environment `content-change-publish` with `IMAP_HOST`, `IMAP_USER`, `IMAP_PASSWORD` and the federation
  rule's id (no `MAPY_API_KEY`: no venue is looked up), and a federation rule for it in the Claude Console. The
  names follow the other two pipelines (`service-sheet-publish`, `events-publish`) and the branch prefix, not the
  mailbox's Czech name: identifiers are English.
- `docs/content-pipelines.md` gets the pipeline's section, its setup and its first run, and the `/fix` table and the
  content release their new kind.

## Open questions

- Whether two open content PRs that edit the same file need a rule: two `content-change/*` PRs, or one and the sheet
  PR, whose run prunes `schedule-exceptions.json` (the events pipeline leaves conflicts to the maintainer; the same
  is proposed here).
- `masses.ts` and `site.ts` (a later version): the regular mass schedule, the sacraments and intentions, the
  contacts, the priest and the homepage carousel are what the parish would most often ask to change, and they are
  TypeScript today. Their values would first move to JSON as the other pages did (`masses.json`, and from `site.ts`
  only the parish's data: `contacts`, `priest`, `parish`, `socialLinks`, `carouselSlides`; the routes, the navigation
  and the settings read from the environment stay code), then join `CHANGE_FILES`. A wrong edit shows on every page
  and in the Bohoslužby calendar, so the regular schedule may need a guard of its own (a preview of the calendar
  changes in the PR, as the schedule exceptions get).
- Replies to the sender (a later version): SMTP with the mailbox's own login, a fixed Czech template, and the
  sender found again after the merge by a hash of the mail's Message-ID.

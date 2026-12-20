# Content changes by e-mail: design

Status: draft, **waiting**. It comes after the conversion of the hand-edited content to JSON (a spec of its own,
not written yet): the pipeline may change JSON files only. A change to the site's texts e-mailed to a new mailbox
becomes a `content-change/*` PR; the maintainer's squash merge releases it through the content release. No plan yet.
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
- The checks that guard the content today (the tests in `src/content/*.test.ts`, the type check, `check.yml`) guard
  these PRs too, and the maintainer reviews every diff before it is published.
- The maintainer learns of every accepted sender's mail that produced nothing through a failed run, as in the events
  pipeline.

## Non-goals

- **No events and no service sheets**: `src/content/news/` and `src/content/service-sheets.json` keep their own
  pipelines and skills. A request about them is refused, naming the right way.
- **No files**: nothing from a mail is staged in `uploads/`, so no new Petrklíč issue, album, poster or form. A request
  that needs the attachment itself on the site ("publish the attached form") is refused. Corrections to the records of
  existing issues and albums (a number, a note, a title) are in scope.
- **No `site.ts` and no `masses.ts`** in the first version: the navigation and site-wide data, and the regular mass
  schedule. They change rarely and a wrong edit shows on every page.
- **No e-mail is sent**, to the senders or anyone else (a reply to the sender is a possible later version; it needs
  SMTP from the mailbox, which is not checked yet).
- No continuing of one request over several mails: an unclear request becomes a draft PR with a question for the
  maintainer, or is refused, and the sender is told by the maintainer.

## Anti-goals (a failure even if it works)

- A published fact that neither the mail nor its attachments state.
- A change wider than the request: a rewritten page for a corrected phone number.
- Something from an attachment published that the request did not ask for (minutes hold names and private matters;
  only what the existing reports publish in kind is published).
- A change to a type or a test, so that a wrong record passes.
- A red run for every spam message.

## Scope of the change

The agent may change only JSON files in `src/content/` (the guard below enforces it): every `*.json` there except
`service-sheets.json` and the `news/` folder. Today that is `schedule-exceptions.json`, `venues.json`,
`petrklic.json` and `gallery.json`; each hand-edited page joins when the conversion turns it into JSON (its values in
a `.json` file, its loader in `src/content/loaders/`). The values that sit in the loaders `petrklic.ts` and
`gallery.ts` today (the Petrklíč texts and editorial board, the Zonerama address) move into their JSON files there.

Never: any `.ts` file (the loaders in `loaders/`, types, tests, and `site.ts` and `masses.ts`, which stay
TypeScript), `news/`,
`service-sheets.json`, and anything outside `src/content/`.

Because JSON holds no code, the publish job may load a changed file through its schema from `main` before it pushes,
as it does for the venue list today. Two rules are checked on the loaded data, per file:

- the uploaded files it links are the same before and after, or fewer (this covers the photo counts and the
  thumbnails the loaders build addresses from);
- text that holds HTML uses only the tags its schema allows ("HTML texts" below).

## Decisions

### Senders and the mailbox

- A **new mailbox** for change requests (its address is the maintainer's choice; the secret `IMAP_USER` of the new
  environment), folders `Zpracováno` and `Odmítnuto`, created by the script as for the other two.
- A **list of its own**, `CHANGE_SENDERS` in `scripts/lib/mail/senders.ts`: the shared senders plus those the
  maintainer adds. A sender of events is not a sender of changes by that alone, nor the other way round.
- The judgment of the sender (one From address, a passing DKIM signature of its provider) is the shared one.

### Which mail is accepted

Judged by script before the agent, as in the events pipeline:

- A stranger: filed in `Odmítnuto`, green run, nothing logged. A known sender failing DKIM: filed, **red** run.
- An accepted mail needs a subject and a body (after the quoted reply and the signature are left out), or a subject
  and a readable attachment. Otherwise it is refused (red run).
- Attachments handed to the agent: PDF, DOCX, PNG, JPG, WebP. The DOCX is converted to text or PDF by the script (as
  the sheet pipeline converts its DOCX), so the agent reads no Office file itself. Other types are ignored and
  counted in the report.
- The attachments live only in the job's scratch folder. They are **not** uploaded as an artifact: the repository is
  public and an attachment may hold more than what is published.

### The agent's run

- A new skill, `parish-change-content`, with an "Unattended run" section, used by the workflow and usable locally.
  It names the files in scope and what each holds, and routes a request to the existing skill when one covers it:
  `parish-manage-exceptions` (a schedule exception), `parish-manage-venues` (a venue or alias),
  `parish-correct-petrklic` (an issue's record only). The converted pages have no command, and the agent's file
  tools cannot write in the checkout (`.github/actions/agent`): it writes the whole edited JSON file into its scratch
  folder, and a new command (`pnpm change-content put <file> <scratch copy>`) copies it over the checkout's file only
  when `<file>` is a JSON file in scope and the copy passes its schema.
- One mail may ask for several changes; they go into one PR, each listed in the report.
- The agent refuses, with a reason in the report: a request about events or service sheets, about a file out of
  scope, one that needs a file on the site, and one it cannot place (no record or page matches). It asks a
  **blocking question** (a draft PR) when the request is clear but a fact is missing or two readings are possible.
- Tier `full`, as the other mail runs.

### The report and the guard

- The JSON report (`report.json`, the structured reports' shape) lists per change: the file, the record or section,
  a one-line summary, its origin (mail text or which attachment), and questions; plus the refusals and the ignored
  attachments.
- `pnpm content-pr` gets the kind `change`: `apply` applies the patch only if it touches nothing but the JSON files in
  scope, and only if every changed file is named in the report and the upload links did not grow. The publish job is
  the events one's shape: a fresh checkout, the App key, no id-token.
- The PR: branch `content-change/<date>`, one per mail, locked, a draft when a blocking question is open. Its body is
  rendered from the report, quoting only what is published.
- No `content-uploads-<sha>` artifact exists for this kind; `content-report-<sha>` is kept as for the others.

### HTML texts

Anything can arrive by mail, and the agent reads it: a mail or an attachment may hold markup, or text written to make
the agent add some. That the agent would leave it out is likely, not certain, so a script decides, not the agent.

- One shared check, `htmlSchema` in a file of its own (`src/lib/shared/html.ts`), used by the schemas of the HTML
  texts (the council's meeting reports, the native priests' biographies): it reads the text with an HTML parser (a
  library, never text patterns: `cheerio` is installed already; the plan confirms it fits with its current
  documentation, or names another) and **refuses** a text that holds a tag or an attribute outside the allowed ones,
  naming it ("tag <script> is not allowed"). It never cleans a text: a silent clean-up would publish something other
  than what the reviewer saw in the diff.
- Allowed: the tags those texts use today (the list is read from the current content when the check is written:
  paragraphs, lists, links, emphasis and line breaks are expected), no attributes but `href` on a link, and an `href`
  that is a site page, an uploaded file or an `https://` address.
- **No sanitizer library** (DOMPurify, sanitize-html): those clean a text, and this check must refuse. The parser
  only reads the text into elements; the allowed list and the refusal are ours, with tests.
- The check stays out of the browser's JavaScript: a client component reaches the venue loader and its schema
  through `masses.ts`, so `html.ts` is imported by no schema a client component reaches (not by
  `lib/shared/schema.ts`, which they share), and the parser moves from `devDependencies` to `dependencies`, as the
  build runs it.
- As it is in the schema, the check runs wherever the file is loaded: the tests, the build, and the publish job
  before it pushes.
- The events and the service sheets also render HTML strings (`EventDetail`, `ServiceSheetPanel`), and their text
  arrives by mail already. Whether their schemas check it was not looked at: the plan looks, and uses the same check
  there if they do not.

### After the PR

- **`/fix` comments** work on a `content-change/*` PR: a comment may correct a change the PR holds, within the same
  scope and guard, or answer a question. The fix run has no attachments (they were not kept): a fix that needs the
  source again means a new mail.
- **Content release**: the merge releases as for the other kinds; this kind brings no files, so the release applies
  none for it.
- **Calendar**: a PR that changes `schedule-exceptions.json` carries the Bohoslužby calendar sync preview's lines
  that need a person in its body, as events PRs carry those of Události.

### Starting the workflow

- `.github/workflows/content-change.yml`, started by the hosting's cron (`cron-scripts/<name>/content-change.php`)
  or by hand; it takes the oldest unread mail and chains up to 5 runs per start, as the events workflow does.
- A new environment `content-change-publish` with `IMAP_HOST`, `IMAP_USER`, `IMAP_PASSWORD`, `MAPY_API_KEY` and the
  federation rule's id, and a federation rule for it in the Claude Console.

## Open questions

- The mailbox's address.
- The first `CHANGE_SENDERS` beyond the shared ones.
- Whether two open `content-change/*` PRs that edit the same file need a rule (the events pipeline leaves conflicts
  to the maintainer; the same is proposed here).
- Replies to the sender (a later version): SMTP with the mailbox's own login, a fixed Czech template, and the
  sender found again after the merge by a hash of the mail's Message-ID.

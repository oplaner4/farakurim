---
paths:
  - "src/**/*.test.ts"
  - "scripts/**/*.test.ts"
  - "src/content/**"
---

# Tests and the real content

The content in `src/content/` changes without its tests: a content workflow edits only the JSON files and never a test.
A test that knows what the content says today fails on a correct change and blocks its pull request.

- **A test may check that the real content keeps a rule** (unique ids, order, links that lead to a page, a venue that
  exists), **never what it says now**: no counts, sums, names, or a record found by its id, year or position.
- **A loader's test checks every stored record** against what the loader built from it, not one record picked by name.
- **A schema's test breaks a small sample written in the test** (`sample`), never a copy of the real file, which may lose
  the block or the second item the test breaks. The one test on the real file is that the schema accepts it.
- **The one exception** is a value something outside the repo depends on: the churches' calendar locations in
  `src/content/masses.test.ts`, as changing one rewrites every upcoming service in the Bohoslužby calendar. Say why in a
  comment beside such a value.

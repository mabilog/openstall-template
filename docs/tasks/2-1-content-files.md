# 2.1 Content files and validation

**Goal:** one set of schemas that every reader and writer of content uses.

**Depends on:** 1.5
**Read first:** `context/content-format.md`, `context/architecture.md`, `context/writing-a-module.md`, `context/puck.md`, `questions.md` (2)

## Steps

1. `builder/content/schemas.ts`: Zod schemas for every file in `content-format.md`. Infer the TypeScript types from them.
2. `builder/content/read.ts`: loads content for the store at build time, validates it and gives typed results.
3. `builder/content/puck-data.ts`: converts a page plus `layout.json` to Puck's shape and back.
4. `builder/content/migrations.ts`: an ordered list per file type. Each takes version n and returns n + 1. Empty for now, with one test migration.
5. `builder/content/walk.ts`: `walkItems()`, as described in the content format.
6. `builder/content/check.ts`: `checkContent()` for the rules that span files. Add `npm run content:check` and run it before `build`.
7. `StoreData` and its helpers in `builder/store/`, passed as `metadata` by store pages and the editor.
8. The final settings of the first five items, from the table in the content format. The controls may be plain for now:
   - `localizedText()` and formatted text edit English only and keep other languages untouched. Task 4.4 adds the language menu.
   - `linkTo()` offers a page or a typed address. Task 5.3 adds the full picker.
   - `image()` offers photos already in `public/images/`. Task 2.4 adds uploading.
9. Move the starter page to the final format. Add a small valid version of every other file, including the four legal pages.
10. First plain versions of Header (store name, links to pages) and Footer (small print), because tasks 2.3 to 5.5 need them. Task 6.1 finishes them.

## Watch for

- Validate an item's shared settings strictly and its own settings loosely. A module added by a developer has settings the builder has never seen.
- An unknown item type is skipped in the store with a build warning. It must not break the page or lose its data on save.
- A file with a newer `schemaVersion` than the builder knows must fail with a clear message, not be guessed at.
- Formatted text is HTML. Draw it only after cleaning it with the allowed list, even though it was cleaned on save.
- Converting to Puck's shape and back must give exactly the same file.

## Checks

- [ ] Every starter file passes; a missing field, wrong type and unknown version each fail with the file and place named
- [ ] Round trip test: page to Puck and back is byte for byte equal
- [ ] Each rule under "Checks beyond the schema" has a passing and a failing test
- [ ] Editing English text on an item that also has French keeps the French
- [ ] `build` stops when content is invalid

## Not in this task

Writing files, editor screens.

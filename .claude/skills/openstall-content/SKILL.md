---
name: openstall-content
description: Change the content format or any file under content/ or tests/sample-store/. Covers schemas in builder/content/schemas.ts, schemaVersion and migrations, IDs, Localized text, cents, item walking, content checks, serialization and the sample store. Use whenever a task adds or renames a field, adds a file kind, or edits the owner's JSON.
---

# Openstall: content format and files

The content format is the contract between the editor, the store, export and import, and it lives in Git. Read `docs/context/content-format.md` first. The code in `builder/content/` implements it.

## Where things are

| Need | File |
| --- | --- |
| Types and Zod schemas | `builder/content/schemas.ts` |
| File names and kinds | `builder/content/files.ts` |
| Reading and parsing, including the newest format | `builder/content/parse.ts`, `read.ts` |
| Migrations | `builder/content/migrations.ts` |
| Walking items (never write your own recursion) | `builder/content/walk.ts` |
| Checks across all files | `builder/content/check.ts` |
| Puck shape and back | `builder/content/puck-data.ts` |
| Locks | `builder/content/locks.ts` |
| Cleaning formatted text | `builder/content/html.ts` |
| Tests | `builder/content/content.test.ts`, `edit.test.ts` |
| Sample store the tests use | `tests/sample-store/` |

## Rules

- Every JSON file has `schemaVersion`. It is 1 today, but 2 for `layout.json` and 3 for templates.
- Adding an optional field whose absence means the old behaviour keeps the number.
- Renaming, removing, or changing the type of a field needs a new number and a migration. In `migrations.ts`, entry 0 goes from version 1 to 2, entry 1 from 2 to 3, and so on.
- Text a visitor reads is `Localized` (`{ en?, fr? }`). Never plain text.
- Money is a whole number of cents (`Cents`), such as `1800` for 18.00. Never do money arithmetic with decimals.
- IDs match `^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$`. IDs never change and are never reused. Names and addresses may change.
- Links to pages, products and collections store the ID, not the address.
- Formatted text allows only the tags listed in `content-format.md`. Clean it on save and on import.
- Files are written by `serialize()`: two-space indent, sorted keys, final newline.
- The Puck shape is never written to disk. `content` in the Puck data must stay empty. If it is not, stop the save and report a bug.

## Workflow for a format change

1. Update `schemas.ts`. Keep the type inferred from the schema, not written twice.
2. Decide: optional addition (no migration) or a breaking change (new `schemaVersion` plus a migration in `migrations.ts`).
3. Add the check that the new rule needs to `check.ts`. Errors stop a save, warnings do not.
4. Update `tests/sample-store/` so it uses the new format. Tests run on that copy, never on the real `content/`.
5. Add a test in `content.test.ts`: one valid case, and one case for each new error.
6. Update `docs/context/content-format.md` in the same commit, as AGENTS.md requires.
7. If the change needs a code release before the content can be saved, say so. Releases are covered by `openstall-release`.

## Reading the real content

Do not open a whole page file to find one item. Use the tool:

- `npm run content:get -- pages/home --outline`: every module and block, as a tree with IDs.
- `npm run content:get -- pages/home --keys`: the top-level keys and their sizes.
- `npm run content:get -- pages/home 'modules.#<id>.props.blocks'`: one part by path. Quote the path, because zsh treats `#` as a comment.

## Editing the real content

- Use the editor, or make the smallest diff possible in `content/`. Do not reformat files by hand.
- `npm run content:check` validates every file in `content/`. It runs before every build.
- Required modules and fixed page IDs (`home`, `privacy`, `terms`, `returns`, `shipping`) must always exist.

## Checks

- Run `npm run content:check` and `npm run test:unit`.
- A format change also needs `npm test`, because the saving tests write to a copy of the sample store.

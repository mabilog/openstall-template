# 2.2 Save to files on a local computer

**Goal:** Save writes the draft to `content/`, safely.

**Depends on:** 2.1
**Read first:** `context/architecture.md`, `questions.md` (1, 10)

## Steps

1. `builder/storage/types.ts` with the `Storage` interface, and `local.ts` for disk. The revision is a hash of `content/` and `public/images/`.
2. `GET /api/editor/content`: every content file and the revision.
3. `POST /api/editor/save`:

```ts
type SaveRequest = { base: string; changes: FileChange[]; message?: string };
type SaveResponse = { revision: string };
```

4. The server's order of checks: user (from 3.1), paths, size, schemas, HTML cleaning, custom CSS (from 4.3), `checkContent()` on the full result, locks (from 3.6), nobody else changed the content, write. A save that changes nothing makes no commit.
5. Draft store in IndexedDB: changed files, new photos and the base revision, for the whole site and not one page. Replace the simple draft from 1.3.
6. Save button with a list of what changed. Status: No changes, Unsaved changes, Saving, Saved, Could not save.
7. Discard changes, with a confirmation, for one page or everything.

## Path rules

Allow only the file names in `content-format.md`, where `<id>` matches the ID rule and `<name>` is one of the five template names, and `public/images/<name>` where the name is lower-case letters, digits and hyphens ending in `.webp` or `.jpg`. Compare the resolved path as well. Refuse symbolic links.

## Watch for

- Check everything first. Then write all the temporary files, and only then rename them. A crash in the middle of the renames can still leave a mix; on a developer's computer Git undoes that, so do not build more. GitHub saves in 3.2 have no such gap.
- Two tabs with the editor open would overwrite each other's draft. Use the browser's Web Locks: the second tab says the editor is open elsewhere and offers to take over.
- A draft can be older than the builder. Store the format version with it and run migrations before use.
- If a save fails, the draft stays exactly as it was.
- Edits made while a save is running stay unsaved.
- The local storage may run only in development. Until task 3.1, every `/api/editor/` route returns 404 in a production build. From 3.1 on, a production build without GitHub settings refuses to save with a clear message.
- Refuse a request whose `Origin` is another site.

## Checks

- [ ] Save, clear browser data, reload: the page is the same
- [ ] `../package.json`, an absolute path, an encoded path and `content/other.json` are all refused with 422
- [ ] When the third of five files cannot be written, none of the five has changed
- [ ] A second tab cannot change the draft while the first is open
- [ ] Saving from an old revision gives 409, and the draft is kept
- [ ] In a production build, `/api/editor/content` and `/api/editor/save` return 404
- [ ] One invalid file among three stops all three

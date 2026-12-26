# 3.4 Restore an earlier version

**Goal:** the owner can go back to any of the last 20 saves of a page.

**Depends on:** 3.3
**Read first:** `context/architecture.md`, `context/content-format.md`

## Steps

1. `GET /api/editor/versions?file=content/pages/home.json`: date, person and revision for the last 20 commits that touched the file.
2. Versions panel in the page menu. Choosing one shows it in the preview, read only, with a clear banner.
3. "Restore this version" puts it in the draft. The person then presses Save, and Publish when they want it live. Each makes a new commit. History is never rewritten.
4. For developers: "Restore the whole store to this save", which puts every content file and photo of that commit in the draft. Undoing an import needs it (task 7.1). From task 5.7 on, it keeps the current reviews.
5. The same for theme, products, menus and store settings, from their own screens.

## Watch for

- An old file may have an older format. Run migrations before showing it.
- It may use a photo that was deleted since. Bring the photo back from that revision, or show a clear gap with a warning.
- It may use a module that no longer exists. Show a placeholder and keep the data.
- It may link to a deleted page or product. Restoring is allowed; the link shows as broken in the editor.
- Restoring a page does not restore the shared header, theme or products. Say so in the panel.
- The list shows saves on `qa`. Mark the ones that were published once task 3.7 exists. To undo a bad publish quickly, 3.7 has its own button.
- Local development has no history in this feature. Show "Versions are available once the store is online".

## Checks

- [ ] Change a page three times, restore the first version, save: the page matches the first and history has a fourth entry
- [ ] Looking at an old version does not touch the draft
- [ ] Restoring over unsaved changes asks first
- [ ] Restoring the whole store brings back products, theme, pages and photos together, in one commit
- [ ] A version from before a format change opens

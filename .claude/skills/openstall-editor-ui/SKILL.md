---
name: openstall-editor-ui
description: Change the Openstall editor in builder/editor/ or app/(editor)/, including the Puck config, fields, screens, drafts, item actions, editor text and the layout. Use for any editor screen, field or Puck behaviour, and for Puck traps such as an empty root row, reversed slots, or "Maximum update depth exceeded".
---

# Openstall: the editor

The editor is at `/editor` and runs in the browser on top of Puck 0.24.3, pinned exactly. Read `docs/context/puck.md` (the traps we have already hit) and `docs/decisions/puck.md` before a change. Puck's interfaces change between versions, so read the installed package's own documentation in `node_modules/@puckeditor/core` before using any API. Do not rely on memory of it.

## Boundaries

- The editor writes only to `content/` and `public/images/`. It never writes code.
- The editor calls `/api/editor/*` routes for every read and write. It never imports `builder/storage/`, `builder/auth/` or `builder/reviews/`.
- Store pages never import from `builder/editor/`, not even through another file. One such import sends the editor to every shopper. `scripts/check-build.ts` catches it after a build.
- Hiding a button is not a permission check. The server checks everything again.
- No outside services. The editor loads no font, script or style from Puck's servers or any CDN. Puck's `cdn.puck.run` font is why the editor imports `@puckeditor/core/no-external.css`. Keep it that way.
- Puck Cloud and Puck AI are not used.

## Text

- Every label, message and button text the owner reads comes from `builder/editor/messages/en.json` through `useEditorText()`. Add the key to `en.json`; `MessageKey` is inferred from it.
- Server error codes map to `error.<code>` keys. Add the key whenever you add a code.
- Add each key to `fr.json` too, in French, with a narrow no-break space before `?`, `!` and `;`. The type check fails when one is missing. Avoid a sentence that needs a plural.
- Dates: `useDateText()`. Labels of modules and settings: `useDefinitions()` or `useLabel()`.
- Add a new screen to the list in `tests/french.spec.ts`.
- A text the store shows uses `LocalizedField` or `RichTextField`. They draw a box for each language that is on; tests find them as "Name (English)". The language menu changes the preview only.
- Sizes of space are pixels, through `SizeField` in `fields/style-field.tsx`, where developers set the limits.

## Puck traps to keep

1. Import `@puckeditor/core/no-external.css`, never `puck.css`.
2. The empty default-zone row accepts drops that vanish. It stays hidden, and `data.content` must be empty after every change.
3. Slots are declared in reverse only in the editor's config, through `slotsLast()` in `builder/editor/config.tsx`.
4. Pass store data with `storeMetadata()`. A key named like a slot is treated as one.
5. The preview's root slots are as tall as the window; `builder/editor/preview.css` fixes that.
6. Selectors from `createUsePuck()` must return the same value for the same state. Select one boolean at a time, not a new object. A new object causes "Maximum update depth exceeded".
7. Undo joins changes made within about a quarter of a second. Tests must pause between steps.
8. Delete, copy, paste and duplicate go through `builder/editor/item-actions.ts`.
9. A `richtext` field's `onChange` must never change identity. `RichTextField` keeps one stable function. A new function each render causes the update loop above.
10. An item hidden on this device must stay mounted in the editor, because Puck needs its element.
11. Use `inline: true` with `puck.dragRef` on the outermost element, to avoid a wrapper that changes layout.

## Drafts and saves

- Edits go into a draft in the browser (IndexedDB through `idb`, in `builder/editor/state/draft-db.ts`). The preview shows the draft at once.
- Save sends the changed files and the starting revision. The server answers `content-changed` if someone else saved first. The editor must show that, not overwrite it.
- The editor never shows a shopper-only file, and never shows an error as "saved".

## Accessibility

Editor controls meet WCAG 2.2 AA: contrast, visible focus and full keyboard use. The Move buttons are the keyboard route for reordering, so keep them working. The editor on a narrow window shows the "larger screen" message from `en.json` instead of a broken layout.

## Tests

- Add a Playwright test in `tests/editor.spec.ts` for any new drag, drop, or editor flow. Use a real mouse, not a script, where the decision doc says so.
- Editor tests run in Chromium. `npm run test:browsers` also runs Firefox and WebKit. Run it for any change to drag and drop.
- Never run the tests against the real `content/`. They use `tests/sample-store/` through `.test-store/`.

Then run the gate in `openstall-verify`.

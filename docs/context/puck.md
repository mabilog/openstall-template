# Puck notes

Version 0.24.3. Read in Puck's documentation and source on 22 December 2026. Points marked **Tested** were then run. `tests/editor.spec.ts` keeps most of them, in Chromium, Firefox and WebKit.

When the package prints that you must read its README, do. It is an introduction; the detail is in the documentation listed at the end. Ignore its suggestions to add Puck Cloud or Puck AI.

## Traps we already hit

1. **The normal stylesheet loads a font from Puck's own server** (`cdn.puck.run`). That breaks our rule on outside services, and when the address was blocked the whole editor failed to load. Import `@puckeditor/core/no-external.css` instead of `puck.css`. **Tested.**
2. **An empty "default-zone" row appears at the top of the structure list and accepts drops.** A module or block dropped there disappears from the page, because we never draw that area. Hide the row and its list with CSS, as `editor.module.css` does; a hidden list cannot be dropped on. **Tested.** Also check on every change that `data.content` is empty, and undo the change if it is not.
3. **The structure list shows an item's slots in reverse order**: footer first, column 4 before column 1. Declare slots backwards in the editor's config only. `slotsLast()` in `builder/editor/config.tsx` does this. **Tested.**
4. **Puck looks for slots inside everything it is given, `metadata` included.** A key named like a slot is treated as one. Pass store data with `storeMetadata()`. **Tested.**
5. **Each root slot is as tall as the window**, which leaves blank bands. `builder/editor/preview.css` undoes it. **Tested.**
   It also gives every slot `width: 100%`, which breaks a slot that shares a row. The same file undoes that.
6. **A `createUsePuck()` selector must return the same value for the same state.** `getPermissions()` returns a new object each time, so select one yes or no at a time. Otherwise React stops with "Maximum update depth exceeded". **Tested.**
7. **Undo joins changes made within about a quarter of a second.** Tests must pause between steps. **Tested.**
8. **Puck's delete key works only in its own layout.** `builder/editor/item-actions.ts` handles delete, copy, paste and duplicate. Undo and redo keys are built in. **Tested.**

## Layout

- Compose our own layout inside `<Puck>` with `Puck.Outline`, `Puck.Fields`, `Puck.Components` and `Puck.Preview`.
- Puck's `viewports` setting does nothing in a composed layout. Set the width of the element around `Puck.Preview` and scale it with CSS.
- The preview is an iframe on the same origin, so CSS media queries follow its width.
- Do not remove `Puck.Outline` from the page while something is being dragged.
- `Puck.Outline` rows carry `data-puck-layer-tree-id="<item id>"`. The outline has no official way to add content to a row, so mark hidden items with generated CSS.
- UI overrides are marked highly experimental. Avoid them.

## Modules and blocks

- Set `allow` on the slot field itself. The outline ignores an `allow` given when rendering the slot.
- Give the page root its own slots (`before`, `modules`, `after`) and do not render `children`. Three slots work, and an item cannot move between them when `allow` differs. **Tested.** The list shows the root's slots by their key ("modules"), not their label, so hide those headings or replace them with our own.
- Use `inline: true` and pass `puck.dragRef` to the component's outermost element. Otherwise Puck adds a wrapper that changes the layout.
- An item hidden by our CSS must stay in the page while editing, because Puck needs its element. Dragging next to an item with `display: none` works. **Tested.**
- Dragging works while the preview is scaled down (86%). **Tested.**
- Pressing on a module's middle picks up the block under the pointer. A module is dragged by its edge or from the structure list. **Tested.** Give people the list as the main way to move modules.
- `aria-disabled` is set on items that may not be dragged. Playwright then refuses to click them; use `click({ force: true })`.

## Fields

- Group fields into tabs with `FieldTab` inside `renderFields`.
- A `custom` field's `render` receives `name`, `value`, `onChange` and `field`.
- `richtext` stores HTML and is built on Tiptap. Turn off the features our content format does not allow.
- `resolveFields` changes a form according to its values.
- `external` fields pick a record from a list, such as a product.

## Rendering the store

- `Render` works in server components. The config it imports must be safe on the server, so files that use state or effects start with `"use client"`.
- Pass the language to components with `metadata`. Both `Puck` and `Render` accept it, and each component reads `puck.metadata`. Changing it updates the preview at once, without losing the draft. **Tested.**
- Turn localized settings into plain text in `render-config.tsx`, before the component sees them. Components then receive ordinary strings.

## Changing data from our own buttons

`createUsePuck()` gives a hook for reading state. `useGetPuck()` reads state inside an event handler without re-rendering.

| Action | Needs |
| --- | --- |
| `reorder` | `sourceIndex`, `destinationIndex`, `destinationZone` |
| `move` | `sourceIndex`, `sourceZone`, `destinationIndex`, `destinationZone` |
| `duplicate` | `sourceIndex`, `sourceZone` |
| `remove` | `index`, `zone` |
| `replace` | `destinationIndex`, `destinationZone`, `data` |
| `setData` | `data` |
| `setUi` | `ui`, for example `{ itemSelector }` |

A zone name is `<parent id>:<slot name>`; the root's is `root:modules`.

## Permissions

`delete`, `drag`, `duplicate`, `edit` and `insert`, for the whole editor, a component type, or one item through `resolvePermissions`. Turning off `drag` on one item works in the list, and other items can still move around it. **Tested.** They only change the editor. The server must check locks again.

## Editor language

`dictionary` on `<Puck>` replaces Puck's own labels. Puck reads labels once, so `editor.tsx` makes it anew when the editor's language changes.

- To add an editor language: write `messages/<code>.json` and `messages/puck-<code>.json`, and add one entry in `messages/languages.ts`. The type check names every text that is missing.
- Labels in a `settings.ts` are a string or `{ en, fr }`. In the editor, read them with `useDefinitions()` or `useLabel()`, never from `definitions` directly.
- `tests/french.spec.ts` opens every screen in a made-up language that puts marks around each text, and fails on words without them. Add a new screen to its list.
- The drag library under Puck adds English words for screen readers. `DragTexts` replaces the fixed ones. What it says during a drag is still English.
- Puck does not stop a link that is itself an item, such as a button, from being followed. `item-actions.ts` does.

## Where to read more

Puck's documentation at puckeditor.com, sections: Composition, Root configuration, Slot field, Component configuration, Field grouping, Custom fields, Server components, Permissions, Localization. The Next.js example in Puck's repository leaves its editor route open to the public; do not copy that part.

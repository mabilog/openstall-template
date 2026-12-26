# 1.3 Editor layout and previews

**Goal:** the editor screen, with the panel on the left and a live preview on the right in three widths and full screen.

**Depends on:** 1.2
**Read first:** `context/puck.md`, above all "Three traps we already hit"

## Screen

```text
+--------------------------------------------------------------------+
| Page name | Desktop  Tablet  Mobile  Full screen | Undo Redo status |
+---------------------+----------------------------------------------+
| Structure | Add     |                                              |
| Hero                |                                              |
|   Heading           |          live preview, scaled to fit         |
|   Button            |                                              |
| Multicolumn         |                                              |
+---------------------+                                              |
| Heading settings    |                                              |
| Content Style Visib.|                                              |
+---------------------+----------------------------------------------+
```

## Steps

1. `/editor` loads the editor in the browser only, with no server rendering. It returns 404 in production builds until task 3.1.
2. Left panel, about 360 px: Structure or Add on top, settings for the selected item below. Selecting an item never replaces the structure list.
3. Top bar: page name, device buttons, full screen, undo, redo, draft status.
4. Preview: an element at the device's real width around `Puck.Preview`, scaled down when the space is narrower. Show the width and scale under it.
5. Move up, Move down, Duplicate and Delete buttons for the selected item, for people who do not drag.
6. Editor text in `builder/editor/messages/en.json`, read through one small `useEditorText()` hook. Task 4.5 adds French without touching the screens.
7. Draft: keep edits in the browser and restore them on reload.
8. `/editor/preview`: the draft with no controls, in a new tab. It updates when the draft changes.
9. Below 1024 px wide, show a message asking for a larger screen.

## Watch for

- Puck's own device buttons do nothing in a composed layout.
- Keep the selected item and scroll position when the device changes.
- Do not lose the draft silently if browser storage is full. Say so in the status.

## Checks

- [ ] The preview iframe is exactly 1280, 768 and 360 px wide inside, whatever the window size
- [ ] Clicking an item in the preview selects it in the list, and the reverse
- [ ] Every reorder can be done with the keyboard only
- [ ] Undo and redo work for text, moves, deletes and duplicates
- [ ] Reload restores the draft
- [ ] The browser contacts no address except our own while the editor opens and runs
- [ ] The structure list reads in the same order as the page and shows no "default-zone"
- [ ] Full screen shows the draft with no editor controls
- [ ] `/editor` returns 404 after `build` and `start`

## Not in this task

Saving to files, other screens, sign-in.

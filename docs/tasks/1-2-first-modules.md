# 1.2 First two modules and three blocks

**Goal:** Hero, Multicolumn, Heading, Text and Button work as plain React components with settings that Puck can read.

**Depends on:** 1.1
**Read first:** `context/architecture.md`, `context/writing-a-module.md`, `context/puck.md`, `context/styling.md`

## Steps

1. Write the five components and their stylesheets.
2. `builder/store/item-definition.ts`: the type of a `settings.ts` file. Data only.
3. `settings.ts` for each of the five, then `registry.ts`.
4. `builder/store/render-config.tsx`: builds the store's config from the registry, sets `inline: true` and passes `root` to each component. `builder/editor/config.tsx` adds the forms and tabs to it. The page root has a slot named `modules` whose `allow` list is the module names.
5. A cookie-themed starter page in `content/pages/home.json`, shown at `/` with Puck's `Render` in a server component.

## Settings

| Item | Content | Style |
| --- | --- | --- |
| Hero | Blocks (heading, text, button), image, image description | Scheme, height (small, medium, large), alignment |
| Multicolumn | 2, 3 or 4 columns, one slot each (heading, text, button) | Scheme, alignment |
| Heading | Text, level (H1 to H3) | Alignment, text size |
| Text | Text | Alignment, text size |
| Button | Label, link | Filled or outline, text size |

## Watch for

- Reducing the number of columns hides content. Keep the hidden columns' data, so raising the number brings it back. Say so under the setting.
- Store pages import `render-config.tsx` only. See "Two configs, one drawing" in `context/architecture.md`; it is the easiest mistake to make here.
- An item hidden on every device renders nothing in the store, but must stay mounted in the editor.

## Checks

- [ ] `/` shows the starter page at 360, 768 and 1280 px without sideways scrolling
- [ ] No file in `modules/` or `blocks/`, except `settings.ts`, imports from Puck or `builder/editor/`
- [ ] Adding a block to `registry.ts` is the only step needed for it to appear in the editor config
- [ ] No script loaded by `/` contains `puck-layer-tree-id`, tested against a production build. Keep this test for good

## Not in this task

Translated text, image upload, link picker. Use plain text fields for now.

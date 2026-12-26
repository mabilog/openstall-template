---
name: openstall-module
description: Add or change a store module (a full-width band such as Hero, Multicolumn, Footer) or a block (content inside a module such as Heading, Text, Button) in modules/ or blocks/, including its settings.ts and its line in registry.ts. Use whenever the task says a module, block, section or settings for one.
---

# Openstall: write a module or block

Read `docs/context/writing-a-module.md` and `docs/context/styling.md` before the first change. They are the source. This skill lists the pattern in the code so you can check your work against it.

## The folder

Each module or block is a folder with exactly three files:

| File | Holds |
| --- | --- |
| `component.tsx` | Plain React. Props type, then the component. |
| `settings.ts` | Data only: label, content and style settings, defaults. |
| `styles.module.css` | Everything inside `@layer modules`. Theme variables only. |

Then add one line to `registry.ts`. Nothing else. The editor config reads the registry.

Look at `modules/hero/` and `blocks/heading/` as the reference pair.

## component.tsx

- Props start with `root: ItemRootProps` and the component spreads it on its outermost element: `<section {...root}>`.
- Add `store: StoreData` only when the module needs products, menus, links or fixed text.
- A slot arrives as a component: `blocks: ComponentType<{ className?: string }>`. Render it as `<Blocks className={styles.blocks} />`.
- Text, images and links arrive as final values. The module never reads localized text itself. Use `hrefFor`, `imageUrl`, `t` and `StoreImage` from `builder/store/`.
- No `async`, no `fetch`, no file reads, no `import "server-only"`. The same file runs on the server for the store and in the browser for the preview.
- No visible text of its own. A visitor-facing string comes from content or `store.text`.
- A missing or unknown setting falls back to a default. It must not crash.
- Keep state and effects in a small `"use client"` part, not the whole module.

## settings.ts

- Export one `ItemDefinition<Props>` named after the item, such as `export const hero`.
- Use the helpers `localizedText()`, `localizedRichText()`, `linkTo()`, `image()`, and `{ type: "slot", ... }`. They describe a setting. They never return a form control.
- Put shared appearance settings under `style` (`scheme`, `align`). Put the module's own settings under `content` or `style`.
- Set `defaults` for every setting, so a new item looks right with no edits.
- Set `textSize` if the item has text sizes per device.
- For a slot that is drawn only at some setting values, use `shownFrom: { setting, value }`.
- A module takes `area`, `required` or `template` only when the content format says so (see `docs/context/content-format.md`).

**Labels:** write `{ en: "Alignment", fr: "Alignement" }` for every `label`, `note`, option and part of a module that ships with Openstall. A plain string is only for a private module in one language.

**Fixed text** that a module shows itself, such as "Add to cart", goes in `builder/store/default-text.ts` in both languages, and is read with `t(store, key)`. If the key starts with a new place, add that place to `GROUPS` in `builder/editor/screens/texts.tsx`.

**Parts:** mark inner elements that owners may want to style with `data-part="name"`, and name them in `parts`. `sharedStyles: { width: false }` leaves out a shared style setting that makes no sense.

## registry.ts

- Import the settings and add it to `modules` or `blocks`. Keep the key in PascalCase, such as `Hero`. The key is saved in page files, so never rename one.
- `registry.ts` imports `settings.ts` files only.

## Import rules

Modules and blocks may import `builder/store/` and `builder/cart/`, and each other's shared parts. They may never import Puck, `builder/editor/`, `builder/content/`, `content/`, `builder/catalog/`, storage, auth or reviews. `npm run lint` enforces this. `tests/lint-rules.test.ts` proves the rules still bite.

## Tests

- Non-trivial settings logic (a number that decides what shows, a size calculation) gets a Vitest test beside it, like `builder/store/item.test.ts`.
- A new item must pass the content checks in `builder/content/content.test.ts` as a valid item. Add a sample to `tests/sample-store/` if the item appears in a page.
- The production build must not load editor code. `npm run build` runs `scripts/check-build.ts` after it. A new module that imports the editor fails here.

## Checklist (from writing-a-module.md)

- Works with empty text, one word, and three times the expected text
- French text, often longer, does not overflow
- Works in light, tint and dark schemes
- No `h1` unless it is the home page hero
- Images have a description or are marked decorative
- Usable by keyboard, with a visible focus
- Two copies on one page do not affect each other
- Missing or unknown settings fall back to defaults

Then run the gate in `openstall-verify`.

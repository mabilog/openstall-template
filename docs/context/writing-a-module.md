# How a module or block is written

Each one is a folder with three files, plus one line in `registry.ts`.

## 1. `component.tsx`

Plain React. No Puck import, no hard-coded visible text, `{...root}` on the outermost element.

```tsx
export type HeadingProps = {
  root: ItemRootProps;
  store: StoreData; // only if the module needs it, from task 2.1
  text: string; // already in the visitor's language
  level: "h1" | "h2" | "h3";
  align: "left" | "center" | "right" | "inherit";
};

export function Heading({ root, text, level: Tag, align }: HeadingProps) {
  return (
    <Tag {...root} className={styles.heading} data-align={align}>
      {text}
    </Tag>
  );
}
```

A slot arrives as a component: `<Blocks className={styles.blocks} />`.

The same file runs on the server for the store and in the browser for the preview. So: no `async` component, no `fetch`, no file reading, no `import "server-only"`. Products, menus, links and fixed text come from `store`.

```tsx
<a href={hrefFor(store, link)}>{label}</a>
<StoreImage store={store} image={image} sizes="(max-width: 767px) 100vw, 50vw" />
```

## 2. `settings.ts`

```ts
export const heading: ItemDefinition<HeadingProps> = {
  label: { en: "Heading", fr: "Titre" },
  component: Heading,
  content: { text: localizedText({ label: "Text" }) }, // { type: "text" } before task 2.1
  style: { align: { type: "radio", label: "Alignment", options: alignOptions } },
  textSize: { desktop: 40, tablet: "auto", mobile: "auto" },
  defaults: { text: { en: "New heading", fr: "Nouveau titre" }, level: "h2", align: "inherit" }, // text is localized from task 2.1
};
```

This file is data. `localizedText()`, `linkTo()` and `image()` return a description such as `{ type: "localizedText", label }`, and `builder/editor/config.tsx` decides which form control to show. Never import a form control here: `registry.ts` is loaded by store pages.

The server reads the same descriptions to find slots, translations and formatted text when it checks a save.

`{ type: "menu", label }` lets the owner pick one of the store's menus and saves its ID. `linkTo({ label, only: "url" })` takes a typed address only.

A component also gets `isEditing`, true only in the editor's own preview. Use it only when an owner could not reach something otherwise, as the announcement bar does to show all its texts.

`{ type: "products", label }` lets the owner pick a collection or single products and saves IDs. Read it with `listedProducts(store, value, most)`, which leaves out what is deleted or a draft. Draw each with `ProductCard`.

`{ type: "video", label }` takes a YouTube link and saves its ID and start time. Draw it with `blocks/video/`, which loads the player only after a press.

`{ type: "icon", label }` picks one of the drawings in `blocks/icon/icons.ts` and saves its name.

A module or block that always draws the page's main title (`h1`) itself says `drawsTitle: true`, so that the editor can warn about a page with none or two.

A new module should look finished. Give its slot starting blocks in `defaults` with `starter("Heading", { text, level: "h2" }, 32)`; the last number is the text size.

A block that depends on its module, such as a question that is open when it is the first, finds its place and the module's settings in `store.places[id]`. Never count or search for this yourself.

Pass `first={store.firstPhoto === root["data-item"]}` to `StoreImage`, so that only the first photo of a page loads at once. An item that draws photos from the catalogue says `showsPhotos: true` in its settings. When a photo is missing, draw `Placeholder` while `isEditing`, and nothing in the store.

`builder/store/section.module.css` has the band, the title, the card columns and the photo shapes that most modules share. The width setting is shared too: start it with `defaults.style.width`.

If a number setting decides whether a slot is drawn, say so on the slot: `shownFrom: { setting: "columns", value: 4 }`. Below that number, the structure list marks it "Not shown", or leaves it out when it is empty.

The builder adds the Visibility tab, text sizes, shared styles, custom CSS and locks.

## 3. `styles.module.css`

Everything inside `@layer modules`. Theme variables only. Work at 360, 768 and 1280 px.

## Checklist

- Works with empty text, one word, and three times the expected text
- French text is often longer than English; nothing overflows
- Works in all three colour schemes
- No `h1` by default, except in the hero on the home page
- Images have a description or are marked decorative
- Can be used by keyboard, with a visible focus
- State and effects only in a small `"use client"` part, not the whole module
- Two copies on one page do not affect each other
- Unknown or missing settings fall back to the defaults instead of crashing

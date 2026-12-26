# Add a module

For a developer who has not seen this project. You will write a small module, "Baker's note": a round photo, a quote in two languages, a name, and one setting of its own. It takes about half an hour. Then do the same for the module you need.

A **module** is a full-width band of a page. A **block** is a piece of content inside one, such as a heading. Both are written the same way.

## Before you start

1. Run `npm install` and `npm run dev`.
2. Open http://localhost:3000/editor. On your own computer you need no account.
3. Look at http://localhost:3000/editor/style-guide. It shows the modules that exist already. Perhaps you need no new one.

## 1. The component

Make the folder `modules/bakers-note/`. In it, `component.tsx`:

```tsx
import type { ItemRootProps } from "@/builder/store/item";
import { Placeholder } from "@/builder/store/placeholder";
import section from "@/builder/store/section.module.css";
import type { StoreData } from "@/builder/store/store-data";
import { StoreImage, type Photo } from "@/builder/store/store-image";
import styles from "./styles.module.css";

export type BakersNoteProps = {
  root: ItemRootProps;
  store: StoreData;
  isEditing?: boolean;
  photo: Photo | null;
  note: string;
  name: string;
  photoSize: "small" | "large";
  scheme?: "plain" | "tint" | "dark";
};

export function BakersNote({ root, store, isEditing, photo, note, name, photoSize }: BakersNoteProps) {
  return (
    <section {...root} className={section.section}>
      <figure className={styles.inner} data-photo-size={photoSize}>
        {photo || isEditing ? (
          <div className={section.shape} data-shape="circle" data-part="photo">
            {photo ? <StoreImage store={store} image={photo} sizes="240px" first={store.firstPhoto === root["data-item"]} /> : <Placeholder className={section.placeholder} />}
          </div>
        ) : null}
        <blockquote className={styles.note} data-part="note">{note}</blockquote>
        {name ? <figcaption data-part="name">{name}</figcaption> : null}
      </figure>
    </section>
  );
}
```

- `{...root}` goes on the outermost element. It carries the ID, the colours, the hidden devices and the owner's own styles.
- `note` and `name` are already in the visitor's language.
- `isEditing` is true only in the editor. An owner sees a placeholder there until a photo is chosen, and shoppers see nothing.
- `data-part` names the parts an owner can reach with custom CSS.
- The same file runs on the server and in the browser. So it may not fetch data, be `async` or read files.

## 2. The settings

`settings.ts` tells the editor which form to draw. It is data only:

```ts
import { image, localizedText, type ItemDefinition } from "@/builder/store/item-definition";
import { schemeOptions } from "@/builder/store/options";
import { BakersNote, type BakersNoteProps } from "./component";

export const bakersNote: ItemDefinition<BakersNoteProps> = {
  label: { en: "Baker’s note", fr: "Mot du boulanger" },
  component: BakersNote,
  content: {
    photo: image({ label: { en: "Photo", fr: "Photo" } }),
    note: localizedText({ label: { en: "Note", fr: "Mot" } }),
    name: localizedText({ label: { en: "Name", fr: "Nom" } }),
  },
  style: {
    scheme: { type: "radio", label: { en: "Colours", fr: "Couleurs" }, options: schemeOptions },
    photoSize: {
      type: "radio",
      label: { en: "Size of the photo", fr: "Taille de la photo" },
      options: [
        { label: { en: "Small", fr: "Petite" }, value: "small" },
        { label: { en: "Large", fr: "Grande" }, value: "large" },
      ],
    },
  },
  parts: { photo: { en: "Photo", fr: "Photo" }, note: { en: "Note", fr: "Mot" }, name: { en: "Name", fr: "Nom" } },
  defaults: {
    photo: null,
    note: { en: "Write a few words from the person who bakes.", fr: "Écrivez quelques mots de la personne qui cuisine." },
    name: { en: "First name", fr: "Prénom" },
    photoSize: "small",
    style: { scheme: "tint" },
  },
};
```

- `localizedText()` gives one box for each language, and `image()` a photo with a description in each. You write nothing else for the translations.
- `photoSize` is this module's own setting. Its value arrives in the component under the same name.
- `scheme` is a shared setting: `{...root}` already carries it, so the component does not use it.
- Labels are for owners, who may use the editor in French. Write both languages.
- `defaults` must hold every setting, so that a new module looks finished.

## 3. The styles

`styles.module.css`:

```css
@layer modules {
  .inner {
    align-items: center;
    display: flex;
    flex-direction: column;
    gap: var(--space-5);
    margin-inline: auto;
    max-width: var(--page-width);
    text-align: center;
  }

  .inner [data-part="photo"] {
    width: 120px;
  }

  .inner[data-photo-size="large"] [data-part="photo"] {
    width: 240px;
  }

  .note {
    font-family: var(--font-heading);
    font-size: calc(28px * var(--text-scale, 1));
    line-height: 1.3;
    margin: 0;
    max-width: 36ch;
    overflow-wrap: anywhere;
  }

  @media (max-width: 767.98px) {
    .note {
      font-size: calc(22px * var(--text-scale, 1));
    }
  }
}
```

Everything goes inside `@layer modules`, and colours, fonts and spaces come from the theme's variables. Then the module follows the owner's theme. `docs/context/styling.md` lists the variables.

## 4. The registry

Add two lines to `registry.ts`:

```ts
import { bakersNote } from "./modules/bakers-note/settings";
```

and in the list `modules`:

```ts
  BakersNote: bakersNote,
```

The name `BakersNote` is saved in the pages, so never rename it once somebody has used it.

## 5. Look at it

1. Reload the editor. Click the hero, press **Add**, and press **Add** beside "Baker's note".
2. Type in the English and the French box, and choose a photo.
3. Look at it as Desktop, Tablet and Mobile, and in both languages.
4. In the **Style** tab, try all three colours and your own setting.
5. Try an empty text, one word, and a very long text.
6. Press **Save**. Open http://localhost:3000/en and http://localhost:3000/fr.

Save wrote to `content/pages/home.json`. Look at the change with `git diff`.

## 6. Lock it

A lock stops owners, but not developers.

1. Select the module and open the **Locks** tab. Owners do not have this tab.
2. **Lock its place** keeps owners from moving, deleting, duplicating or hiding it. **Lock some settings** keeps single settings as they are.
3. Press **Save**.
4. Stop the server and start it as an owner: `LOCAL_ROLE=owner npm run dev`. The locked part can no longer be changed. The server checks this too, not only the editor.

## 7. Check it

```bash
npm run lint
npm run typecheck
npm run test:unit
npm run build
```

`npm run lint` refuses an import that would send editor code to shoppers. `npm run build` checks the finished pages for it once more. Stop `npm run dev` before you build.

Then commit the folder, `registry.ts` and the page. How it reaches the live site: [releasing.md](releasing.md).

## More

- `docs/context/writing-a-module.md` has every kind of setting, blocks inside a module, and a checklist.
- Good examples: `modules/image-with-text/` takes blocks, `modules/featured-products/` shows products, `modules/slideshow/` has a small part that runs in the browser.
- Fixed words that a module shows itself, such as "Add to cart", go in `builder/store/default-text.ts`.
- A **block** goes in `blocks/`, in the list `blocks` of `registry.ts`, and in `allow` of each module that may hold it.

## If something goes wrong

| You see | Do |
| --- | --- |
| The module is not under Add | Check both lines in `registry.ts`, and reload |
| "does not exist in type" at a setting | The names in `settings.ts` and in the component's props must be the same |
| A lint error about an import | A module may use only `builder/store/`, `builder/cart/` and other modules or blocks |
| The colours do not change with the scheme | Use the theme's variables, and put `{...root}` on the outermost element |

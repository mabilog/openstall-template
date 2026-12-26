# Content format

This is the contract between the editor, the store, and export and import. Task 2.1 turns it into Zod schemas in `builder/content/schemas.ts` and infers the types from them.

## Rules

- Every JSON file starts with `schemaVersion`. It is 1, but 2 for `layout.json` and 3 for templates. Renaming, removing or changing the type of a field needs a new number and a migration. Adding an optional field whose absence means the old behaviour keeps the number. The task that adds a field writes it into this file.
- Text a visitor reads is always `Localized`, from the first version. Adding it later would mean migrating every page.
- IDs match `^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$`. They are used in file names, CSS and HTML, so nothing else is allowed.
- IDs never change and are never reused. Names and addresses can change.
- Files are written with two-space indentation, sorted keys (`schemaVersion`, `id` and `type` first; see `serialize()`) and a final newline, so Git differences are readable.

## Shared types

```ts
type Localized = { en?: string; fr?: string }; // missing means "not translated"
type Html = Localized;                         // cleaned HTML, see below
type Cents = number;                           // whole number, 1800 means 18.00
type DeviceId = "desktop" | "tablet" | "mobile";
type ImageRef = { src: string; alt: Localized; decorative: boolean; width: number; height: number };
type LinkRef =
  | { kind: "page"; pageId: string }
  | { kind: "product"; productId: string }
  | { kind: "collection"; collectionId: string }
  | { kind: "cart" }
  | { kind: "url"; url: string; newTab?: true }; // https:, mailto: or tel: only
type Seo = { title: Localized; description: Localized; image: ImageRef | null };
```

Links to a page, product or collection store its ID, so changing an address never breaks a link.

Formatted text allows only `p`, `h3`, `h4`, `ul`, `ol`, `li`, `strong`, `em`, `a[href]` and `br`. Clean it on the server when saving and again when importing. Links follow the `LinkRef` address rules.

## Items

```ts
type Item = {
  type: string;            // key in registry.ts
  props: {
    id: string;            // unique in the whole store
    visibility: Record<DeviceId, boolean>;
    textSize?: { desktop: number; tablet: number | "auto"; mobile: number | "auto" };
    css?: string;          // the owner's custom CSS for this item
    style?: ItemStyle;     // below
    locks?: { position?: true; settings?: true | string[] }; // modules only
    [setting: string]: unknown; // the module's own settings; slots hold Item[]
  };
};
```

```ts
type ItemStyle = {         // a missing key follows the theme or the module
  scheme?: "plain" | "tint" | "dark";
  background?: string;     // #rrggbb
  paddingTop?: number; paddingBottom?: number; radius?: number; // pixels, 0 to 1000
  marginTop?: number;      // pixels, -1000 to 1000
  width?: "narrow" | "normal" | "full";
  align?: "left" | "center" | "right";
  border?: boolean;
};
```

### Finding what is inside an item

Many rules need to walk the tree: unique IDs, locks, copying, translations, cleaning HTML. Use one function, `walkItems()` in `builder/content/walk.ts`, everywhere.

- For a type in the registry, `settings.ts` says which settings are slots, localized text, formatted text, links and images.
- For an unknown type, treat an array whose entries all have `type` and `props.id` as a slot. Keep everything else as it is, and never draw it.

### Final settings of the first five items

Fixed here so that nothing has to be migrated between tasks 2.1 and 6.2:

| Item | Settings |
| --- | --- |
| Hero | `blocks: Item[]`, `image: ImageRef \| null`, `height`, `style.scheme`, `style.align` |
| Multicolumn | `columns: 2 \| 3 \| 4`, `column1` to `column4: Item[]`, `style.scheme`, `style.align` |
| Heading | `text: Localized`, `level`, `style.align` |
| Text | `text: Html`, `style.align` |
| Button | `label: Localized`, `link: LinkRef \| null`, `look` |
| Video | `video: Video \| null`, `cover: ImageRef \| null`, `title: Localized`. Without a cover, the picture comes from YouTube |

A missing `style.align` means "follow the module". `"inherit"` is never saved; `render-config.tsx` passes it to the component when the value is missing.

The settings of every other module and block are in its own `settings.ts`. A video is saved as what its link says, never as the link:

```ts
type Video = { service: "youtube"; id: string; start: number; tall?: true }; // seconds; `tall` is a Short, 9:16
type ProductList = { from: "all" } | { from: "collection"; collectionId: string } | { from: "chosen"; productIds: string[] };
```

Registry keys are PascalCase, such as `Hero` and `ImageWithText`. `data-module` and `data-block` use the same key in kebab case: `hero`, `image-with-text`.

## Files

| File | Holds |
| --- | --- |
| `content/site.json` | Store name, email, languages, countries, shipping, menus, redirects |
| `content/theme.json` | Colours, fonts, sizes, spacing, logo |
| `content/custom.css` | Store-wide custom CSS |
| `content/layout.json` | Announcement bar, header and footer, shared by every page |
| `content/pages/<id>.json` | One page each, including the legal pages |
| `content/templates/<name>.json` | `product`, `collection`, `search`, `cart`, `not-found` |
| `content/products.json` | Products |
| `content/collections.json` | Groups of products |
| `content/reviews.json` | Approved reviews. Optional; missing means none |
| `content/text/en.json`, `fr.json` | Fixed store text, such as "Add to cart" |

```ts
type PageFile = {
  schemaVersion: 1;
  id: string;              // the file name; "home" is fixed
  slug: string;            // "" for home; lower-case letters, digits, single hyphens
  title: Localized;
  seo: Seo;
  hidden?: true;           // the address works, but the site map, the search and search engines leave it out. Set in the file, not in the editor
  modules: Item[];
};
type TemplateFile = Omit<PageFile, "slug" | "title" | "seo" | "hidden" | "schemaVersion"> & { schemaVersion: 3 };
type LayoutFile = { schemaVersion: 2; before: Item[]; after: Item[] };

type ThemeFile = {
  schemaVersion: 1;
  logo: { image: ImageRef | null; widthDesktop: number; widthMobile: number; icon: ImageRef | null };
  schemes: Record<"plain" | "tint" | "dark", {
    background: string; text: string; muted: string; // colours as #rrggbb
    accent: string; onAccent: string; border: string;
  }>;
  fonts: { heading: FontId; body: FontId; headingWeight: 400 | 500 | 600 | 700; scale: number }; // scale 0.9 to 1.2
  shape: { radius: number; buttonRadius: number; borderWidth: number };
  spacing: { pageWidth: number; modules: "compact" | "normal" | "roomy" };
  cards?: { stars: boolean; badge?: boolean; summary?: boolean; secondPhoto?: boolean; shape?: "square" | "portrait" | "landscape" }; // product cards; left out: square, with the badge only (5.7, 6.4)
};
type TextFile = { schemaVersion: 1; text: Record<string, string> }; // key such as "cart.addToCart"

type SiteFile = {
  schemaVersion: 1;
  name: string;
  email: string;
  languages: { enabled: ("en" | "fr")[]; default: "en" | "fr" };
  countries: { default: "CA" | "US" };
  shipping: Record<"CAD" | "USD", { flat: Cents; freeFrom: Cents | null }>;
  menus: { id: string; name: string; links: MenuLink[] }[];
  redirects: { from: string; to: LinkRef }[]; // "from" has no language prefix
};
type MenuLink = { id: string; label: Localized; link: LinkRef; children: Omit<MenuLink, "children">[] };

type Product = {
  id: string;
  slug: string;
  status: "active" | "draft";
  publishedAt: string | null; // set once, when it first becomes active; used by "Newest"
  name: Localized;
  summary: Localized;
  description: Html;
  photos: ImageRef[];
  options: { id: string; name: Localized; values: { id: string; label: Localized }[] }[]; // 0 to 2
  variants: {
    id: string;
    choice: Record<string, string>; // option ID to value ID; {} when there are no options
    sku: string;
    available: boolean;
    price: { CAD: Cents | null; USD: Cents | null };
    compareAt: { CAD: Cents | null; USD: Cents | null };
    photo?: string; // the address of one of the product's photos, shown when this variant is chosen (5.4)
  }[];
  details: { id: string; title: Localized; body: Html }[];
  badge: Localized | null;
  seo: Seo;
};
type Collection = {
  id: string; slug: string; title: Localized; description: Html;
  image: ImageRef | null; productIds: string[]; seo: Seo;
};
```

```ts
type Review = {
  id: string;              // given when the shopper sent it
  productId: string;
  rating: 1 | 2 | 3 | 4 | 5;
  name: string;            // the name the shopper chose to show
  text: string;            // plain text
  language: "en" | "fr";   // the page it was written on
  photos: ImageRef[];      // 0 to 3; the description is "Photo 1 from <name>'s review"
  createdAt: string;       // the day only, 2026-12-23
};
type PendingReview = Omit<Review, "photos">; // photos sit beside it in the zip
```

`reviews.json` is `{ schemaVersion, reviews: Review[] }`. Stars, name and text never change after a review is saved.

Fixed page IDs that must always exist: `home`, `privacy`, `terms`, `returns`, `shipping`.

Required modules: exactly one of each, and nobody can delete it. Each is added by the task in brackets.

| File | Required module |
| --- | --- |
| `layout.json` | `Header` in `before`, `Footer` in `after` (2.1) |
| `templates/product.json` | `ProductDetails` (5.4) |
| `templates/collection.json` | `CollectionGrid` (5.4) |
| `templates/cart.json` | `Cart` (5.5) |
| `templates/search.json` | `SearchResults` (5.6) |
| `templates/not-found.json` | `NotFoundMessage` (6.5) |

`products.json` is `{ schemaVersion, products: Product[] }`; `collections.json` is the same with `collections`.

Version 2 of the templates (5.4) gave each its required module, and version 3 (6.5) did the same for `not-found.json`, which was still empty. `NotFoundMessage` has `title`, `text`, `label` and `link`.

Version 2 of `layout.json` (6.1) has the logo, the menus and the cart link as blocks. The migration adds `Logo`, `Menu` and `CartLink` to the header and a `Menu` to the footer, and moves the switchers into `panel`.

| Item | Settings (6.1) |
| --- | --- |
| Header | Slots `logo`, `panel` (menu and switchers, behind a button below 1024 px) and `blocks` (search and cart link). `logoPlace: "left" \| "center"`, `fixed: "never" \| "always" \| "up"`, `line: "shown" \| "none"` |
| Footer | `blocks: Item[]`, `smallPrint: Localized`, `columns: 1 to 4`, `email: "shown" \| "hidden"` |
| AnnouncementBar | Optional, in `before`. `blocks: Item[]`, `seconds: 5 to 10` |
| Menu | `menu`: the ID of a menu in `site.json`, `look: "row" \| "list"` |
| SocialLinks | One `LinkRef \| null` for each network, of the kind `url` |
| LanguageSwitcher, CartLink | `look` |

Version 2 of a template has its required module. The migration in `builder/content/migrations.ts` puts it there for a store made before, with the layout in `starter-templates.ts`. A release keeps the published content and migrates it, so the live site gets the module even though nobody published a template.

## Between our files and Puck

Puck needs its own shape while editing. Convert at the edges, in `builder/content/puck-data.ts`, and never write Puck's shape to disk:

```ts
// editing
{ content: [], root: { props: { title, slug, seo, hidden, before, modules, after } } }
// "content" must stay empty. If it is not, stop the save and report a bug.
```

`before` and `after` come from `layout.json` and are split out again on save. This keeps the files readable and lets us replace Puck.

## Checks beyond the schema

`checkContent()` looks at all files together and returns a list of problems:

- An item ID, page ID, product address or page address used twice
- A fixed page or a required module missing, or a required module there twice
- A redirect whose "from" is also a real page or an address the store uses itself, or that leads to another redirect
- A link, menu, collection or redirect that points at something missing (warning; the store leaves the link out)
- A Menu block that shows a deleted menu (warning; the store leaves the block out)
- An item whose type is not in the registry (warning; the store skips it)
- A block in a module that does not accept it
- A variant whose `choice` does not match the options, or two variants with the same choice
- A review ID used twice
- A review of a product that is missing (warning)
- A photo that is not in `public/images/`
- `compareAt` not higher than `price` (warning)

Errors stop a save. Warnings are shown and do not.

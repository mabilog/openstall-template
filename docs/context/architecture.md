# Architecture

## Stack

| Need | Package | Version |
| --- | --- | --- |
| Framework | next, react, react-dom | 16.5.3, 19.3.1, 19.3.1 |
| Language | typescript | 5.9.3 |
| Editor engine | @puckeditor/core | 0.24.3 |
| Validation | zod | 4.6.7 |
| Languages | next-intl | 4.17.4 |
| Sign-in | better-auth | 1.7.31 |
| GitHub | octokit | 5.0.7 |
| Clean formatted text | sanitize-html | 2.19.0 |
| Check custom CSS | css-tree | 3.2.1 |
| Search in the store | minisearch | 7.2.0 |
| Zip files | fflate | 0.8.4 |
| Waiting reviews | @vercel/blob | 2.9.0 |
| Safe review photos | sharp | 0.35.6 |
| Draft in the browser | idb | 8.0.4 |
| Tests | vitest, @playwright/test, @axe-core/playwright | 5.1.2, 1.66.1, 4.14.1 |
| Types | @types/node, @types/react, @types/react-dom | 22.20.8, 19.3.4, 19.3.0 |
| Lint | eslint, eslint-config-next, typescript-eslint | 9.39.5, 16.5.3, 8.77.0. ESLint 10 waits for `eslint-plugin-react`, which `eslint-config-next` brings and which supports up to 9 |
| Server-only guard | server-only | 0.0.1 |

`package.json` has one override: `@vercel/blob` 2.9.0 brings an old `zod` with a known fault. Take the override out when `@vercel/blob` is updated.

Versions were checked on 22 and 23 December 2026. `@vercel/blob` 3 was a few days old and needs Node 22, so the plan stays on 2.9.0. Node 20.9 or newer.

## Folders

```text
AGENTS.md
registry.ts             Lists the store's modules and blocks
app/
  (store)/[locale]/     Store pages, in each language
  (editor)/editor/      Thin routes that load the builder
  api/editor/           Content, save, images, status, versions, publish
  api/auth/             Sign-in
  api/reviews/          The public review form
builder/
  store/                All that store pages need: item attributes, store config, CSS, links, images
  editor/               Editor config, layout, custom fields, screens. Never imported by store pages
    fields/             Shared fields: visibility, text size, image, localized text
    messages/           Editor text: en.json, fr.json
  content/              Schemas, reading, migrations, draft
  storage/              Local disk and GitHub, behind one interface
  auth/                 Sign-in and the allowed-user check
  catalog/              getProducts, getProduct, getCollections
  cart/                 Cart state and totals
  reviews/              Waiting reviews: Vercel Blob and a local folder
modules/<name>/         component.tsx, settings.ts, styles.module.css
blocks/<name>/          Same three files
content/                See content-format.md
public/images/          Uploaded photos
scripts/                Content check, build check and releases, run with scripts/run.mjs
tests/                  Playwright; unit tests sit beside the code. They run on `tests/sample-store/`, never on the real content
```

## Who may import what

Enforce this with `no-restricted-imports` in ESLint, set up in task 1.1.

| Code in | May import |
| --- | --- |
| `modules/`, `blocks/` | `builder/store/`, `builder/cart/`, each other's shared parts. Never Puck, `builder/editor/` or `content/` |
| `registry.ts` | `settings.ts` files only |
| `builder/store/` | `registry.ts`, `builder/content/` (reading), `builder/catalog/`, `builder/cart/` |
| `app/(store)/` | `builder/store/`, `builder/content/`, `builder/catalog/` |
| `builder/catalog/` | `builder/content/`, `builder/store/`. Server only; modules use the helpers in `builder/store/products.ts` |
| `builder/editor/`, `app/(editor)/` | Anything except `builder/storage/`, `builder/auth/` and `builder/reviews/` in browser code |
| `builder/storage/`, `builder/auth/`, `builder/reviews/` | Server only. Start each file with `import "server-only"` |

## Two configs, one drawing

`builder/store/render-config.tsx` says how each item is drawn. Store pages and full screen use it. `builder/editor/config.tsx` starts with `"use client"`, takes the same config and adds forms and tabs. This split was measured on the draft: with one shared config, the store page downloaded an extra 480 KB (uncompressed) of editor code; with two, none of it.

## What a module receives

The preview runs in the browser and the store runs on the server, so a module cannot load its own data. Pages build one `StoreData` object and pass it as Puck `metadata` with `storeMetadata(store)`. That wraps it in a function, because Puck searches every object it is given for keys named like a slot: the theme's `spacing.modules` broke every page. `render-config.tsx` hands it to every component as `store`.

```ts
export type StoreData = {
  locale: "en" | "fr";
  defaultLocale: "en" | "fr";
  site: SiteFile;
  theme: ThemeFile;
  text: Record<string, string>;     // fixed store text in this language
  pages: { id: string; slug: string; title: Localized }[];
  products: Product[];              // active only
  collections: Collection[];
  ratings: Record<string, Rating>;  // by product ID, only those with a review: count, average, number per star
  reviews: Review[];                // the current product only
  current: { productId?: string; collectionId?: string; page?: number; path?: "cart" | "search" };
  imageUrls: Record<string, string>; // editor only: unsaved photos to blob addresses
};
```

Helpers in `builder/store/` take it as their first argument: `hrefFor(store, link)`, `linkProps(store, link)` (for an `<a>`, with the new tab), `imageUrl(store, image)`, `t(store, key, values)`. It holds data only, never functions, because parts of it cross from server to browser. The one exception is `searchDocuments`, which only the editor sets, and the editor is all in the browser. A `"use client"` part gets just the fields it needs, not the whole object.

Passing the whole catalogue is right for a small shop. If a store passes about 200 products, load only what the page uses.

## Prices and the country

Store pages are static, so the server does not know the shopper's country. `<Price>` in `builder/store/price.tsx` is the only thing that draws an amount. It writes both currencies, each in a `data-currency` element. `builder/store/country.ts` holds the script in `<head>` that puts the saved country on `<html>` as `data-country`, and the CSS that hides the other currency. Anything else that differs per country uses `data-currency` too, so it can never disagree with the prices. Client parts read the country with `useCountry(store.site.countries.default)`.

## Product and collection pages

- `app/(store)/[locale]/store-page.tsx` loads the store and draws a page or template for every route.
- `ProductDetails` puts one client component, `ProductChoice`, around its two slots. Blocks read the choice with `useProductChoice()`. The variant in `?variant=` is read after loading, so the page stays static.
- Collection pages are built in the grid's first order. For any other order the browser sorts all cards of the collection, which the page already holds, and the address is `?sort=`.
- A `"use client"` part imports `builder/store/text.ts`, `products.ts`, `price.tsx` and the hooks, never `store-data.ts`: that one brings the content format, and so zod, to every shopper. Give it `forClient(store, "price")`.
- The editor opens a template as a page called `template:product`. `pageAt()`, `pagePath()` and `templateOf()` know the difference. What it shows is picked in the top bar and kept nowhere.

## The cart

- `localStorage` holds `{ version: 1, lines: [{ productId, variantId, quantity }] }`. `parseCart()` drops every line that is not exactly that.
- `useCart()` is `null` until the browser has read it. Say nothing about the cart until then. `useCartCount()` is for a link to it.
- `cartTotals()` in `builder/cart/totals.ts` is the only place that adds up an order. It has no browser code, so the server can use it too.
- `store.current.lines` holds example lines. Only the editor sets it, and then the shopper's own cart is neither shown nor changed.

## Reviews

- `aboutProduct(store, content, id)` gives the store as a product's page shows it, with that product's reviews, newest first.
- A save may add a review or delete one, or delete a photo of one. `findReviewEdits()` refuses anything else, for developers too.
- The photo files of a deleted review go in the same save (`lostReviewPhotos()`), unless something else shows them.
- Waiting reviews are in `builder/reviews/`: private Vercel Blob on QA and live, the folder `.reviews/` on a developer's computer. Each is one zip, `<role>/<ID>.zip`. The ID is the time and a random part, and stays the review's ID after approval.
- `canStoreReviews()` in `builder/store/review-form.ts` says whether there is storage. The build asks it to decide whether to show the form, so connecting the store needs a new deployment. All limits of the form are in that file too.
- `receiveReview()` holds every check of `POST /api/reviews`. It is given the waiting list and nothing else, so it cannot reach Git or the content.
- Approving happens in the browser: the review and its photos go in the draft. Only `GET /api/editor/reviews` clears the list, of reviews that are on `main`. Each time it runs costs one listing, so the editor asks when it opens and when the Reviews screen opens.
- `store.reviewForm` is `open`, `preview` (the editor: nothing is sent) or missing (no form).
- "Restore the whole store" and "Go back" leave `reviews.json` and its photos as they are now, so a review that was removed on request does not return. Git's history still has it.

## Export and import

- All of it happens in the browser: `state/bundle.ts` writes and reads the zip, `state/transfer.ts` works out what an import changes. There is no route for it. An import is a draft like any other, and Save checks it again.
- `readBundle()` treats the zip as hostile. It checks names, links, sizes and the number of files before a part is unpacked. The limits are at the top of the file.
- Photos keep their name. One the project has already is skipped: a hash in the name shows that, and the bytes are compared when there is none. The server takes only JPEG and WebP, so an SVG or a PNG that the project lacks becomes a photo with a new name (`prepareDrawing()`), and `movePhotos()` puts that name everywhere.
- A store replaces everything, except that a review the project has stays as it is there. "Restore the whole store" undoes an import, but not for reviews.
- A page gets new IDs and a free address. An owner's import leaves out locks. The server cannot tell an import from other edits, so "only developers import a store" is a rule of the editor; locks are the rule of the server.
- An item without code in this project keeps its data. `missingItem()` in `config.tsx` draws its place, because Puck stops working without a config for every type.
- Photos go one at a time. When GitHub asks for a pause (`too-many`), `sendPhoto()` in `state/store.ts` waits half a minute and goes on. Photos that arrived are not sent again after a failure.

## Search

- `searchDocuments()` makes the texts for one language. The build writes them to `/[locale]/search-index.json`. It imports the content format, so only that route and the editor use it, never a block or module.
- `engine.ts` holds minisearch and is loaded with `import()` through `useSearch()`. Importing it any other way puts the library on every page.
- In the editor `store.searchDocuments` gives the texts of the draft instead.
- Names, photos and prices of the results are in the page itself, so every page grows with the number of products. Above some 300 products, load them with the texts.

## Page layouts in Next.js

Use two root layouts, so the language on `<html>` is right and the editor and store do not share styles by accident:

```text
app/(store)/[locale]/layout.tsx   <html lang={locale}>
app/(editor)/editor/layout.tsx    <html lang={editor language}>
```

Puck copies the editor page's stylesheets into the preview. The editor page must therefore load the store's CSS, and editor CSS must use CSS Modules only, so neither changes the other.

Next.js 16 calls the file that runs before a request `proxy.ts`; older guides say `middleware.ts`.

## How a change reaches the live site

```text
 Edit            Save                    Publish
 draft in   ->   commit on qa       ->   commit on main
 the browser     QA site rebuilds        live site rebuilds
 only you        you and developers      everyone
```

1. The editor opens and loads the saved content from `qa`, with the commit it came from.
2. Edits go into a draft in the browser. The preview shows the draft at once.
3. Save uploads new photos one at a time, then sends the changed files and the starting commit.
4. The server checks the user, the file names, the content and the locks, in that order, then that nobody else changed the content since the starting commit.
5. Storage writes one commit on `qa`. Vercel rebuilds the QA site. The live site does not change.
6. Publish shows what differs between `qa` and `main`. After a confirmation, the server copies `content/` and `public/images/` to `main` in one commit. Vercel rebuilds the live site.

On a developer's computer, Save writes files and there is no Publish.

## Who changes what in Git

| Branch | Code | Content |
| --- | --- | --- |
| `qa` | Developers | Save |
| `main` | Releases only | Publish, and format changes made by a release |

People use one editor, at `/editor` on the live site. It reads and writes `qa`, whatever site it runs on. The QA site has the same editor for developers, so they can test a new version of it; there, Publish is off.

## Storage interface

Everything that reads or writes content for the editor goes through this. Task 2.2 writes the local version and task 3.2 the GitHub version. On GitHub it always means the `qa` branch.

```ts
export type FileChange =
  | { path: string; content: string }
  | { path: string; blob: string } // an image already sent with putImage
  | { path: string; deleted: true };

export interface Storage {
  /** The revision the content is at: a commit on GitHub, a content hash on disk. */
  head(): Promise<string>;
  /** Every content file at a revision. */
  readAll(revision?: string): Promise<{ revision: string; files: Record<string, string>; images: string[] }>;
  /** Content and image paths that differ from now. null: changed, but this storage cannot say which. */
  changedSince(revision: string): Promise<string[] | null>;
  putImage(bytes: Uint8Array): Promise<{ blob: string }>;
  /** Writes all changes or none. */
  commit(input: { base: string; changes: FileChange[]; message: string; editedBy: string }): Promise<{ revision: string }>;
  /** Newest first. Empty on disk. */
  history(path: string | null, limit: number): Promise<Version[]>; // revision, date, author, message
  /** A saved photo, or null. The editor shows it through `GET /api/editor/images/[name]`. */
  readImage(path: string, revision?: string): Promise<Uint8Array | null>;
}

/** Task 3.7. Only on GitHub. */
export interface Publisher {
  /** Saved content compared with the live site. */
  compare(): Promise<{ saved: string; live: string; changed: string[] }>;
  /** Copies all content at "saved" to the live branch, if the live branch is still at "live". */
  publish(input: { saved: string; live: string; message: string; editedBy: string }): Promise<{ revision: string }>;
  /** The last publishes, newest first. */
  history(limit: number): Promise<Version[]>;
  /** Content of an earlier publish, checked before going back. */
  readAll(revision: string): Promise<{ files: Record<string, string>; images: string[] }>;
  /** Puts the live content back to an earlier publish. Saved content stays as it is. */
  goBack(input: { to: string; live: string; files: Record<string, string>; editedBy: string }): Promise<{ revision: string }>;
  /** "building", "done", "failed" or "unknown", from Vercel's report on the commit. */
  build(revision: string): Promise<Build>;
  /** Whether a commit already holds an earlier one. Tells whether the live site runs the last publish. */
  contains(commit: string, earlier: string): Promise<boolean>;
}
```

Routes do not call `commit()` or `publish()` directly. `builder/storage/save.ts` and `publish.ts` check the content, locks and revisions first.

The store itself never uses `Storage`. It reads content from the project at build time, so a store works with the editor removed. Store pages are static, and `generateStaticParams` lists them all.

An address that is not listed is drawn once when somebody asks for it, answers 404 and is then kept until the next deployment. `dynamicParams` stays on for that: with `false`, Next.js would draw one page without knowing the visitor's language. So the pages' server code carries `content/` (`outputFileTracingIncludes` in `next.config.ts`), and `readContent()` skips the checks that need the photos, which the build has made already. Next.js draws a not found page in the browser: without JavaScript a visitor sees only its title.

## Routes

| Route | Who | Task |
| --- | --- | --- |
| `GET /editor` and its screens | Signed in and allowed | 3.1 |
| `GET /editor/preview` | Signed in and allowed (404 in production until 3.1) | 1.3 |
| `GET /editor/style-guide` | Signed in and allowed | 7.2 |
| `GET /api/editor/content` | Signed in and allowed | 2.2 |
| `POST /api/editor/images` | Signed in and allowed | 2.4 |
| `GET /api/editor/images/[name]` | Signed in and allowed | 2.4 |
| `POST /api/editor/save` | Signed in and allowed | 2.2 |
| `GET /api/editor/status` | Signed in and allowed | 3.3 |
| `GET /api/editor/publish`, `POST /api/editor/publish` | Signed in and allowed | 3.7 |
| `GET /api/editor/versions` | Signed in and allowed | 3.4 |
| `GET /api/editor/reviews`, `GET` and `DELETE /api/editor/reviews/[id]` | Signed in and allowed | 5.8 |
| `POST /api/reviews` | Public; adds to the waiting list | 5.8 |
| `/api/auth/[...all]` | Public; Google sign-in, answered by better-auth. Only the addresses the editor uses, listed in the route | 3.1, 7.3 |
| `GET /api/version` | Public; returns only the site's commit | 3.3 |

Error answers share one shape: `{ error: { code: string; message: string; problems?: { path: string; message: string }[] } }`. `code` is a fixed word the editor translates. `message` is for developers.

| Status | Code |
| --- | --- |
| 400 | `invalid-request` |
| 401 | `signed-out` |
| 403 | `not-allowed`, `locked` |
| 404 | `not-found` |
| 409 | `content-changed`, `live-changed`, `release-in-progress` |
| 413 | `too-large` |
| 422 | `invalid-content`, `invalid-path`, `not-live-yet`, `photo-missing`, `build-failed` |
| 429 | `too-many` |
| 502 | `github-unavailable`, `github-token` |
| 503 | `not-set-up`, `reviews-full`, `reviews-closed` |

## Limits to design around

- A Vercel function accepts a request body up to 4.5 MB on the free plan. The newer 20 MB limit is a beta whose setup steps are for paid plans. This is why photos are shrunk in the browser and sent one at a time.
- Vercel's free plan allows 100 deployments a day. Each save is one and each publish is one. It builds one at a time, so a publish right after a save waits for the QA build.
- Vercel Blob is free up to 1 GB, 10,000 reads, and 2,000 uploads and listings a month. Going over closes it for 30 days, with no charge. Only waiting reviews use it.
- GitHub limits how fast content can be created, to about 80 requests a minute. Send photos one after another and slow down when GitHub asks.
- GitHub commits to a private repository deploy on the free plan only when the commit's author owns the Vercel account.

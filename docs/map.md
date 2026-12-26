# Project map

Read this instead of searching: the pictures first, then the row for your task. `scripts/map.test.ts` fails when a file named here is gone, or when a new file in `app/`, `builder/`, `scripts/` or the project folder is missing here. Update the map in the same commit.

## The parts

An arrow means "uses". Only the main ones are drawn; "Rules that decide where code may go" below has the limits.

```mermaid
flowchart TD
  subgraph shopper["Store pages: every shopper downloads these"]
    storeApp["app/(store)/[locale]/"]
    parts["modules/ and blocks/"]
    storeLib["builder/store/"]
    cart["builder/cart/"]
  end
  subgraph owner["Editor: only at /editor"]
    editorApp["app/(editor)/editor/"]
    editor["builder/editor/ (Puck)"]
  end
  subgraph server["Server only"]
    api["app/api/"]
    auth["builder/auth/"]
    storage["builder/storage/"]
    reviews["builder/reviews/"]
    catalog["builder/catalog/"]
  end
  registry["registry.ts: the list of modules and blocks"]
  format["builder/content/: format, checks, migrations"]
  files[("content/ and public/images/ in Git")]
  blob[("Vercel Blob: waiting reviews")]

  storeApp --> storeLib & catalog & format
  storeLib --> registry --> parts
  parts --> storeLib & cart
  catalog --> format --> files
  editorApp --> editor & auth
  editor --> storeLib & format
  editor -. "fetch /api/editor/*" .-> api
  storeApp -. "POST /api/reviews" .-> api
  api --> auth & storage & reviews
  storage --> format & files
  reviews --> blob
```

Never: store pages, modules or blocks to `builder/editor/`; the editor to `builder/storage/`, `builder/auth/` or `builder/reviews/`.

## How a change reaches shoppers

```mermaid
flowchart LR
  draft["Draft in the browser<br/>state/store.ts, draft-db.ts"] -- "Save: api/editor/save" --> qa["qa branch<br/>QA site"]
  qa -- "Publish: api/editor/publish<br/>all saved content, never code" --> main["main branch<br/>live site"]
  code["Code on a working branch"] -- "merge" --> qa
  qa -- "Release: release:prepare, pull request<br/>code, never content" --> main
  main -- "release:finish" --> qa
```

## The site

| Address | File | Content |
| --- | --- | --- |
| `/` | `proxy.ts` sends it to `/en` or `/fr` | `content/site.json` |
| `/en`, `/en/<page>` | `app/(store)/[locale]/[[...slug]]/page.tsx` | `content/pages/` |
| `/en/products/<product>` | `app/(store)/[locale]/products/[slug]/page.tsx` | `content/products.json`, `content/templates/product.json` |
| `/en/collections/<collection>`, and `/page/2` after it | `app/(store)/[locale]/collections/[slug]/page.tsx`, `app/(store)/[locale]/collections/[slug]/page/[page]/page.tsx`, both through `app/(store)/[locale]/collections/[slug]/collection-page.tsx` | `content/collections.json`, `content/templates/collection.json` |
| `/en/cart` | `app/(store)/[locale]/cart/page.tsx` | `content/templates/cart.json` |
| `/en/search` | `app/(store)/[locale]/search/page.tsx` | `content/templates/search.json` |
| `/en/search-index.json` | `app/(store)/[locale]/search-index.json/route.ts` | What the search looks through |
| Header and footer of every page | `app/(store)/[locale]/store-page.tsx` | `content/layout.json` |
| Any address that leads nowhere | `app/(store)/[locale]/not-found.tsx` | `content/templates/not-found.json` |
| `/sitemap.xml`, `/robots.txt` | `app/sitemap.ts`, `app/robots.ts` | Every page, product and collection |
| `/editor` | `app/(editor)/editor/page.tsx` | The draft |
| Around the editor and its preview | `app/(editor)/layout.tsx`, `app/(editor)/editor/layout.tsx` | |
| Around every store page | `app/(store)/[locale]/layout.tsx` | `content/theme.json`, `content/custom.css` |
| `/editor/preview` | `app/(editor)/editor/preview/page.tsx` | The draft, or an earlier version |
| `/editor/style-guide` | `app/(editor)/editor/style-guide/page.tsx` | Every colour, font, text style, icon and module, in the draft's theme |
| `/api/...` | `app/api/`; the list is in `docs/context/architecture.md`, "Routes" | |

## The editor's screens

| Button | File in `builder/editor/` |
| --- | --- |
| Top bar, panels, preview frame | `editor.tsx` |
| Pages | `screens/pages.tsx` |
| Shop: Products, Collections | `screens/shop.tsx`, `product-form.tsx`, `collection-form.tsx` |
| Shop: Reviews | `screens/reviews.tsx`, `waiting-reviews.tsx` |
| Shop: Menus, Store settings | `screens/menus.tsx`, `store-settings.tsx` |
| Shop: Before launch | `screens/launch.tsx` |
| Shop: Export and import | `screens/transfer.tsx` |
| Photos in this store | `screens/photo-library.tsx` |
| Theme, Languages, Store text | `screens/theme.tsx`, `languages.tsx`, `texts.tsx` |
| Versions, Changes, Publish | `screens/versions.tsx`, `changes.tsx`, `publish.tsx` |
| Content, Style, Visibility and Locks tabs of an item | `config.tsx`, `fields/` |

## Find it by task

| You need to change | Open |
| --- | --- |
| A store module (band), e.g. Hero | `modules/<name>/` (component.tsx, settings.ts, styles.module.css) |
| A block inside a module, e.g. Heading | `blocks/<name>/` (same three files) |
| Which modules and blocks exist | `registry.ts` |
| How a setting is described (data only) | `builder/store/item-definition.ts` |
| How items are drawn in the store | `builder/store/render-config.tsx` |
| How items are drawn in the editor | `builder/editor/config.tsx` (form controls per setting) |
| Store page routes and metadata | `app/(store)/[locale]/[[...slug]]/page.tsx`, root layout `app/(store)/[locale]/layout.tsx` |
| Language routing (`/en/...`, redirects) | `proxy.ts`, rules in `builder/store/locales.ts` |
| Editor page | `app/(editor)/editor/page.tsx`, layout in `app/(editor)/editor/layout.tsx` |
| Preview page (no controls) | `app/(editor)/editor/preview/page.tsx` |
| Header: slots, the drawer on small screens, staying on screen | `modules/header/`: `component.tsx`, `drawer.tsx`, `fixed-header.tsx` |
| Everyday modules | `modules/hero/`, `modules/image-with-text/`, `modules/rich-text/`, `modules/multicolumn/`, `modules/faq/`, `modules/testimonials/`, `modules/custom-section/`; what they share is `builder/store/section.module.css`. Tests: `tests/content-modules.spec.ts` |
| A block's place in its module, and the first photo of a page | `builder/store/page-facts.ts` |
| Slideshow, gallery and video | `modules/slideshow/` (`slides.tsx` moves them), `blocks/slide/`, `modules/gallery/` with `blocks/image/`, `modules/video-section/` with `blocks/video/` (`player.tsx`). Tests: `tests/media.spec.ts` |
| Products and collections on any page | `modules/featured-products/`, `modules/collection-list/` with `blocks/collection-card/`; which products a setting shows is `listedProducts()` in `builder/store/collection.ts`; the picker is `builder/editor/fields/products-field.tsx`. Tests: `tests/store-modules.spec.ts` |
| Reading a YouTube link, the addresses of the player and the thumbnail | `builder/store/youtube.ts`; the box in the editor is `builder/editor/fields/video-field.tsx` |
| A photo that opens larger | `builder/store/photo-window.tsx`, used by the gallery and the reviews |
| Icons and their licence | `blocks/icon/icons.ts`; the picker is `builder/editor/fields/icon-field.tsx` |
| Announcement bar and its turns | `modules/announcement-bar/`: `component.tsx`, `rotation.tsx` |
| Blocks of the header and footer | `blocks/logo/`, `blocks/menu/`, `blocks/language-switcher/`, `blocks/country-switcher/`, `blocks/cart-link/`, `blocks/social-links/`. Tests: `tests/header.spec.ts` |
| "Skip to content", the order of header, page and footer | `builder/store/render-config.tsx` |
| Which text a language lacks | `builder/editor/state/translations.ts` |
| Languages screen (French on/off, default) | `builder/editor/screens/languages.tsx` |
| Editor main component | `builder/editor/editor.tsx` |
| Editor text (every owner-facing string) | `builder/editor/messages/en.json`, `fr.json`, used via `use-editor-text.ts` |
| Languages the editor speaks | `builder/editor/messages/languages.ts`; Puck's own words in `puck-fr.json` |
| Products and collections for store pages | `builder/catalog/index.ts` (server); the draft's come from `buildStoreData()` |
| Prices, variants, sorting, money as text | `builder/store/products.ts` |
| Country, currency, the script in `<head>` | `builder/store/country.ts`, `use-country.ts`, `price.tsx`; the switcher is `blocks/country-switcher/` |
| Product page, collection pages | `app/(store)/[locale]/products/`, `collections/`; shared drawing in `store-page.tsx` |
| What a shopper picked on a product page | `builder/store/product-choice.tsx` |
| Product card, sorting and paging a collection | `builder/store/product-card.tsx`, `collection.ts`, `sorted-cards.tsx` (also used by the search results) |
| Cart: state in the browser, totals, order by email | `builder/cart/cart.ts`, `totals.ts`, `order-email.ts`; drawn by `modules/cart/` |
| Search | `builder/store/search/`: what is searched `documents.ts`, the library `engine.ts`, loading it `use-search.ts`. The window is `blocks/search/`, the results `modules/search-results/`, the file `app/(store)/[locale]/search-index.json/` |
| Reviews | `builder/catalog/ratings.ts` (average), `builder/store/stars.tsx`, `modules/product-reviews/`, `blocks/product-rating/`; what may change `builder/content/reviews.ts`; the editor's list `builder/editor/screens/reviews.tsx`. Tests make their own with `tests/helpers/reviews.ts` |
| New and waiting reviews | the form `modules/product-reviews/review-form.tsx`, its limits `builder/store/review-form.ts`, sending `builder/store/send-review.ts`; the server `app/api/reviews/route.ts` and `builder/reviews/`; the editor `builder/editor/screens/waiting-reviews.tsx`, `state/waiting.ts`. Tests: `tests/write-review.spec.ts`, `builder/reviews/reviews.test.ts` |
| Structured data for search engines | `builder/store/structured-data.ts` |
| A page that no search finds (`hidden`), the icon in the browser's tab | `app/(store)/[locale]/[[...slug]]/page.tsx`, `app/(store)/[locale]/layout.tsx` |
| Titles, descriptions, canonical addresses and social photos | `builder/store/page-metadata.ts`; this site's own address is `builder/store/site-url.ts` |
| What is left to do before launch, and pages without one main title | `builder/editor/state/launch.ts`. Tests: `tests/launch.spec.ts` |
| Export and import: the zip and what is refused, what an import changes, its photos | `builder/editor/state/bundle.ts`, `transfer.ts`, `builder/editor/photo.ts` (a drawing becomes a photo). Tests: `tests/transfer.spec.ts`, and `bundle.test.ts`, `transfer.test.ts` beside the code |
| The page for wrong addresses | `modules/not-found-message/`, `app/(store)/[locale]/not-found.tsx` |
| Style guide for designers and developers | `builder/editor/screens/style-guide.tsx`; its examples of every module are made in `builder/editor/state/style-guide.ts`, so a new module or block needs no work here. Tests: `tests/style-guide.spec.ts` |
| Templates in the editor | `builder/content/files.ts` (`TEMPLATE_PAGES`), `builder/editor/state/shown.ts`; their first layout is `builder/content/starter-templates.ts` |
| Menus screen | `builder/editor/screens/menus.tsx`; the logic is in `builder/content/edit-menus.ts` |
| Store settings screen | `builder/editor/screens/store-settings.tsx`; `state/site.ts` changes `site.json` in the draft |
| Link picker | `builder/editor/fields/link-field.tsx` |
| A box that refuses wrong text, prices | `builder/editor/fields/checked-box.tsx` |
| Products and Collections screens | `builder/editor/screens/shop.tsx` (lists), `product-form.tsx`, `collection-form.tsx`; the logic is in `builder/content/edit-products.ts` |
| Fixed store text: originals, slots | `builder/store/default-text.ts` |
| Store text screen | `builder/editor/screens/texts.tsx` |
| Theme screen | `builder/editor/screens/theme.tsx` |
| Style settings every item shares | `builder/store/item.ts` (`ItemStyle`), `builder/editor/fields/style-field.tsx`, `colour-field.tsx` |
| Custom CSS: what is allowed, the box | `builder/content/css.ts`, `builder/editor/fields/css-field.tsx` |
| Add a module to the editor's add panel | `builder/editor/add-panel.tsx` |
| Copy, paste, delete, move a selected item | `builder/editor/item-actions.ts` |
| A form field in the settings panel | `builder/editor/fields/fields.tsx` |
| Show or hide an item per device | `builder/editor/fields/visibility-field.tsx` |
| Text size per device | `builder/editor/fields/text-size-field.tsx` |
| A tab per item (Content, Style, Visibility) | `builder/editor/fields/settings-tabs.tsx` |
| Save dialog (what changes will be sent) | `builder/editor/screens/changes.tsx` |
| Save conflict | `builder/editor/screens/conflict.tsx` |
| Publish screen | `builder/editor/screens/publish.tsx` |
| Version history and restore | `builder/editor/screens/versions.tsx` |
| Pages list | `builder/editor/screens/pages.tsx` |
| Photo library | `builder/editor/screens/photo-library.tsx` |
| Photo shrinking in the browser | `builder/editor/photo.ts` |
| Draft kept in the browser | `builder/editor/state/draft-db.ts` (IndexedDB via idb) |
| Editor state and draft content | `builder/editor/state/store.ts`, `state/content.ts` |
| Calls to `/api/editor` from the browser | `builder/editor/state/api.ts` |
| Live-site status in the editor | `builder/editor/state/site-status.ts` |
| Editor styles | `builder/editor/editor.module.css`, `screens/screens.module.css`, `fields/fields.module.css`, `preview.css` |
| Content file format (types, Zod) | `builder/content/schemas.ts` |
| Content format migrations | `builder/content/migrations.ts` |
| Checks across all content files | `builder/content/check.ts` |
| Read and parse content | `builder/content/parse.ts`, `read.ts` |
| Which file a path is (content kind) | `builder/content/files.ts` |
| Formatted text tags allowed | `builder/content/html.ts` |
| Walk every item in a page | `builder/content/walk.ts` |
| Puck's data shape to and from files | `builder/content/puck-data.ts` |
| Locks (owners may not change locked parts) | `builder/content/locks.ts` |
| Validate a save before writing | `builder/content/prepare-save.ts`, then `builder/storage/save.ts` |
| Publish checks | `builder/storage/publish.ts` |
| Save to disk (development) | `builder/storage/local.ts` |
| Save to GitHub (QA and live) | `builder/storage/github.ts`, `github-repo.ts` |
| Choose disk or GitHub | `builder/storage/index.ts` (`getServices`) |
| Error codes for the editor | `builder/storage/errors.ts` |
| Sign-in and the allowed list | `builder/auth/auth.ts`, `users.ts` (roles), `require-user.ts` |
| Every editor route's check and error shape | `builder/auth/editor-route.ts` |
| Everything a store module may read (StoreData) | `builder/store/store-data.ts` |
| Alignment and colour-scheme choices in settings | `builder/store/options.ts` |
| Store photos | `builder/store/store-image.tsx`; the drawing for a missing one, in the editor only, is `builder/store/placeholder.tsx` |
| Store CSS (layers) | `builder/store/store.css` |
| Item attributes (data-item, data-hide-*) | `builder/store/item.ts` |
| Add a /api/editor route | `app/api/editor/<name>/route.ts` (pattern: `save/route.ts`) |
| Store's own CSS for modules | `modules/*/styles.module.css`, `blocks/*/styles.module.css` |
| Theme values (colours, fonts) | `content/theme.json` |
| Owner's site settings (name, countries, shipping, menus) | `content/site.json` |
| Header and footer | `content/layout.json` (modules: `modules/announcement-bar`, `modules/header`, `modules/footer`) |
| A page's content | `content/pages/<id>.json` |
| Fixed store text (en, fr) | `content/text/en.json`, `fr.json` |
| A text box per language, formatted text, choices, photo field | `LocalizedField`, `RichTextField`, `ChoiceField`, `ImageField` in `builder/editor/fields/fields.tsx` |
| Limits of the padding, margin and corner sliders | `PADDING`, `MARGIN`, `RADIUS` at the top of `builder/editor/fields/style-field.tsx` |
| Rows with up, down and remove; several photos | `builder/editor/fields/list-fields.tsx` |
| What every editor part can read (device, role, content, languages) | `builder/editor/editor-context.tsx` |
| The preview without controls; loading the editor in the browser only | `builder/editor/draft-preview.tsx`, `editor-loader.tsx` |
| Undo inside a text box | `builder/editor/keep-undo.ts` |
| The page's language for screen readers, words of the drag library | `builder/editor/messages/page-language.tsx` |
| A window over the editor; an error in it | `builder/editor/screens/dialog.tsx` |
| Sign-in and "not allowed" pages, signing out | `builder/editor/screens/sign-in.tsx` |
| Products, collections and reviews in the draft | `builder/editor/state/shop.ts` |
| Redirects when an address changes | `builder/editor/state/redirects.ts` |
| Copy, paste, new item, address from a name | `builder/content/edit.ts` |
| What a person calls a file | `builder/content/describe.ts` |
| Where waiting reviews are stored, and what is accepted | `builder/reviews/index.ts`, `inbox.ts`, `receive.ts` |
| The storage interface | `builder/storage/types.ts` |
| Modules and blocks looked up by name, and where each may stand | `builder/store/definitions.ts` |
| The theme as CSS, its fonts, its original values, contrast | `builder/store/theme-css.ts`, `fonts.ts`, `default-theme.ts`, `contrast.ts` |
| Fixed store text in a component, on the server and in the browser | `builder/store/text.ts` |
| Quantity box, formatted text, "works without JavaScript yet" | `builder/store/quantity-box.tsx`, `rich-text.tsx`, `use-ready.ts` |
| Shrinking a photo, for the editor and the review form | `builder/store/photo-canvas.ts` |
| Search: found pages, words and accents | `builder/store/search/places.ts`, `words.tsx` |
| The whole store's custom CSS | `content/custom.css` |
| Settings of Next.js, tests, hosting | `next.config.ts`, `playwright.config.ts`, `vitest.config.mts`, `vercel.json`, `.env.example` |
| Checks on GitHub | `.github/workflows/checks.yml`, `release.yml` |
| Types for packages that have none | `types/sanitize-html.d.ts`, `builder/content/css-tree.d.ts` |
| Helper commands | `scripts/task.ts`, `check.ts`, `content-get.ts`, `content-check.ts`; `run.mjs` starts them |
| Empty the store, for a new one | `scripts/store-empty.ts` (`npm run store:empty`) |
| Release (qa to main, code only) | `scripts/release.ts`, `release-prepare.ts`, `release-check.ts`, `release-finish.ts`, `docs/releasing.md` |
| Build check (no editor in store) | `scripts/check-build.ts` |
| Import rules (who may import what) | `eslint.config.mjs` |

## Folders

| Folder | Holds | Who writes it |
| --- | --- | --- |
| `app/` | Next.js routes: store pages, editor pages, `/api/editor/*`, `/api/auth`, `/api/version` | Developers |
| `modules/`, `blocks/` | Store modules and blocks: the three files each | Developers |
| `builder/store/` | What store pages need. Never imports the editor | Developers |
| `builder/editor/` | The editor in the browser. Never imported by store pages | Developers |
| `builder/content/` | Format, schemas, migrations, checks | Developers |
| `builder/storage/` | Disk and GitHub, server only | Developers |
| `builder/auth/` | Sign-in and checks, server only | Developers |
| `builder/reviews/` | Waiting reviews in private storage, server only | Developers |
| `builder/catalog/` | Products and collections for store pages, server only | Developers |
| `builder/cart/` | The cart in the shopper's browser | Developers |
| `content/` | The owner's site as JSON. The editor's only target | Owners, via the editor |
| `public/images/` | Owner's photos. The editor's only other target | Owners, via the editor |
| `docs/` | Rules, plan, task files, status | Developers |
| `tests/` | Playwright specs, helpers, `sample-store/` (tests use it, not `content/`) | Developers |
| `scripts/` | Content check, build check, release | Developers |
| `.test-store/` | Copy made by tests. Ignored by Git. Never edit | Generated |
| `.next/`, `node_modules/` | Build output and packages. Never read | Generated |

## Rules that decide where code may go

- `modules/`, `blocks/`: may import `builder/store/` and `builder/cart/` (plus each other's shared parts). Never Puck, editor, content, storage or auth.
- `builder/store/`, `builder/content/`: never the editor or server code.
- `app/` store pages: never `builder/editor/`. `app/api/` and `app/(editor)/` are the exceptions.
- `builder/editor/`: never `builder/storage/`, `builder/auth/` or `builder/reviews/`. Call `/api/editor` instead.
- Server-only folders start their files with `import "server-only"`.

`npm run lint` enforces these. Full detail: `docs/context/architecture.md`, "Who may import what".

## Tests

Each file under `tests/` is one area; its name says which. `playwright.config.ts` sets the order. They run on a copy of `tests/sample-store/`, content and photos both, with 172 browser tests after task 7.2.

| Need | File |
| --- | --- |
| Open the editor, save, find an item, start from the sample store | `tests/helpers/browser.ts` |
| Made-up products, reviews, content, a GitHub in memory | `tests/helpers/products.ts`, `reviews.ts`, `content.ts`, `fake-github.ts` |
| No screen has untranslated words | `tests/french.spec.ts`. Add every new screen there |
| Unit tests | Beside the code, `*.test.ts` |

## Where the docs are

| Need | File |
| --- | --- |
| Rules for agents | `AGENTS.md` |
| Next task and status | `docs/status.md`, then `docs/plan.md` |
| A task | `docs/tasks/<n>-<name>.md` |
| Architecture, routes, error codes | `docs/context/architecture.md` (read by section) |
| Content format | `docs/context/content-format.md` |
| Writing a module | `docs/context/writing-a-module.md` |
| Styling | `docs/context/styling.md` |
| Puck traps | `docs/context/puck.md` |
| Decisions the owner made | `docs/questions.md` |
| Setting up the online sites, once | `docs/going-live.md` |
| Releases | `docs/releasing.md` |
| A first module, step by step | `docs/add-a-module.md` |
| Moving a store to a newer template | `docs/updating.md` |
| The guide for owners, in English and French, and its pictures | `docs/owner-guide.md`, `docs/owner-guide.fr.md`, `docs/images/` |

## Helper commands

These answer a question in a few lines. Use them before opening files. Full guide: `docs/tools.md`.

| Need | Command |
| --- | --- |
| The next task, with its files and checks | `npm run task` |
| A named task | `npm run task -- 4.1` |
| Every task and its status | `npm run task -- --list` |
| The gate, printing only failures | `npm run check` (add `-- --full` for browser tests and the build) |
| The item tree of a page | `npm run content:get -- pages/home --outline` |
| One part of a content file | `npm run content:get -- pages/home 'modules.#<id>.props'` |

## Read less

- Start with the row in the first table that matches the task. Stop when you have what you need.
- Read long files by range. Use `grep -n` for a name before you open a file.
- Do not read `.next/`, `node_modules/`, `.test-store/`, `package-lock.json`, `tsconfig.tsbuildinfo`, or `public/images/` (binary).
- Read a task's "Read first" list and nothing else from `docs/`.
- Use the skill that matches the change (`openstall-module`, `openstall-editor-api`, `openstall-content`, `openstall-editor-ui`, `openstall-styling`, `openstall-verify`, `openstall-next-task`, `openstall-release`).

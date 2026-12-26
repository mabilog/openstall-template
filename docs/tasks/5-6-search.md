# 5.6 Search

**Goal:** a visitor finds products, collections and pages from any page, in their language.

**Depends on:** 5.4
**Read first:** `context/architecture.md`, `context/content-format.md`, `context/writing-a-module.md`

## How it works

There is no search service and no server work. The build writes one small index per language, and the browser searches it with `minisearch`.

1. The visitor opens search. Only then does the browser load the library and the index.
2. While they type, up to five products and three other results appear.
3. Enter opens the results page, `/[locale]/search?q=ginger`.

## What is searched

| Kind | Fields, most important first |
| --- | --- |
| Products (active only) | Name, badge, SKU, option values, summary, extra details, description |
| Collections | Title, description |
| Pages | Title, then headings and text of their modules, found with `walkItems()` |

Leave out drafts, the templates and the cart. Use the default language for a text with no translation, as the page itself does.

## Matching

- Ignore capital letters and accents: `erable` finds `érable`.
- Match the beginning of words while typing: `choc` finds `chocolate`.
- Allow one wrong letter in words of five letters or more.
- With several words, results with all of them come first.
- Split words on apostrophes, so `avoine` finds `d'avoine`.

## Parts to build

| Part | Details |
| --- | --- |
| Index | `/[locale]/search-index.json`, a static route. Holds IDs and searchable text only; names, photos and prices for display come from `StoreData` fields |
| Search block | An icon or a box. In the plain header now; task 6.1 finishes the header |
| Search panel | Opens over the page with the box, suggestions and "See all results" |
| Search results module | On the `search` template. Products as cards with the sort menu from task 5.4, then collections and pages as links. 24 products per page |
| No results | An editable text and a collection to show instead, both chosen by the owner |

"Relevant" is the best match first, and is the starting order here. The other three orders work as in a collection.

## Watch for

- The panel is a `<dialog>` with a combobox: arrow keys move through suggestions, Enter opens one, Escape closes and returns focus to the button. Say the number of results to screen readers.
- Show what was typed as text, never as HTML. Highlight matches with elements, not with an HTML string.
- Without JavaScript, the search button is a link to the results page, which says that search needs JavaScript and links to all collections.
- In the editor's preview, build the index from the draft, so new products are found before Save.
- Two countries share one index. A product that is not sold in the visitor's country still appears, marked "Unavailable".
- The results page has `noindex`, and `search` is a reserved page address.
- What people search for is not recorded or sent anywhere.
- Limit the query to 100 characters.

## Checks

- [x] `choc`, `chocolat`, `gingr snap` and `erable` each find the right sample product in the right language
- [x] A draft product and its text are not in the index file
- [x] The search library and index load only after search is opened, or on the results page
- [x] The index for the sample store is under 50 KB, and with 200 products a search takes under 50 ms on a slow phone profile
- [x] Searching `<img src=x onerror=alert(1)>` shows that text and runs nothing
- [x] Sorting results by price follows the visitor's country
- [x] The panel and results work with the keyboard only, and `axe` finds no serious problems
- [x] Back from a product returns to the same results, order and page

## Not in this task

Filters, search history, popular searches and results from outside the store.

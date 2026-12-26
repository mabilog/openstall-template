# 6.5 Legal pages, not found, search engines and accessibility

**Goal:** the store is complete and correct for visitors and search engines.

**Depends on:** 5.8, 6.1, 6.2, 6.3, 6.4
**Read first:** `context/product.md`

## Legal pages

Privacy, Terms, Returns and Shipping: the pages from task 2.1, each with a Rich text module, linked in the footer, in both languages. Short, generic placeholders that begin with "Replace before launch". They are not legal advice, and the handover guide says so. The Shipping page uses the Shipping rates block, not typed numbers.

The privacy text must match what the store does: it stores the country and cart in the shopper's own browser, and contacts YouTube for the picture of a video without a cover photo and when a visitor presses play. For reviews: which details are sent, that they become public after approval, where waiting ones are kept, and how to ask for removal.

## Not found page

A template with an editable "Not found message" module (heading, text, button). It answers with status 404, in the visitor's language. An address with no language prefix gets the default language.

## Search engines

- Title and description for every page, with sensible fallbacks: page name, store name
- `sitemap.xml` with both languages; `robots.txt`; canonical addresses
- Social image, falling back to the first photo, then the logo
- Structured data for products and breadcrumbs
- Nothing from `/editor`, the cart, search results, `?sort=` addresses, drafts or QA is indexed

## Accessibility and speed review

1. Automatic checks with `@axe-core/playwright` on every page type, in both languages and all schemes.
2. By hand: keyboard only, 200% zoom, a screen reader through one full visit from home to cart.
3. Lighthouse on mobile for home, collection and product: performance at least 90, accessibility 100.

## Watch for

- The editor's JavaScript must not reach the store. Check the size of the store's scripts.
- An owner can remove the only H1 or add two. Warn in the editor.

## Checks

- [x] A wrong address gives status 404 with our page
- [ ] **(person)** One full visit with a real screen reader
- [x] axe finds no serious problems on any page type
- [x] A launch list in the editor shows what still says "Replace before launch"
- [x] No Puck editor code in the store's scripts
- [x] Lighthouse on mobile: home, collection and product score at least 90 for performance and 100 for accessibility

# 5.1 Catalogue

**Goal:** one small interface through which everything reads products.

**Depends on:** 2.1
**Read first:** `context/content-format.md`, `context/architecture.md`

## Interface

```ts
export interface Catalog {
  getProducts(filter?: { collectionId?: string; ids?: string[] }): Promise<Product[]>;
  getProduct(by: { id: string } | { slug: string }): Promise<Product | null>;
  getCollections(): Promise<Collection[]>;
  getCollection(by: { id: string } | { slug: string }): Promise<Collection | null>;
}
```

Pages, the cart's server side and later Stripe use this. It is asynchronous so that Medusa or Shopify could replace the files later.

**Modules do not call it.** They run in the browser in the preview, so they read `store.products` and `store.collections`, which the page filled from the catalogue. The helpers below are ordinary functions on that data.

## Steps

1. The interface, and a version that reads the content files.
2. Store pages fill `StoreData` from the catalogue. The editor fills the same fields from the draft, so the preview shows unsaved products.
3. Helpers with unit tests:

| Helper | Does |
| --- | --- |
| `priceFor(variant, currency)` | The price, or null |
| `priceRange(product, currency)` | Lowest and highest among available variants |
| `isBuyable(variant, currency)` | Available and has a price |
| `findVariant(product, choice)` | The variant for the chosen options |
| `sortProducts(products, order, currency)` | A sorted copy. See the rules below |
| `formatMoney(cents, currency, locale)` | Text for display |

4. Three starter products in the content files.

## Sorting

One function for collections and search, so both always agree:

```ts
type SortOrder = "relevant" | "newest" | "price-asc" | "price-desc";
```

| Order | Rule |
| --- | --- |
| Relevant | Keep the order given: the owner's order in a collection, the best match in search |
| Newest | `publishedAt`, latest first |
| Price, low to high | Lowest price among variants that can be bought, in the shopper's currency |
| Price, high to low | The same price, highest first. This matches the "From" price on the card |

Products that cannot be bought in the shopper's country go last in both price orders. Ties keep the order given.

## Watch for

- Draft products must not appear in the store, its sitemap or related products, even if their address is guessed.
- A collection may list a deleted or draft product. Skip it.
- Keep the owner's order inside a collection.
- Modules must not import `products.json`. Add a lint rule.

## Checks

- [x] Unit tests for each helper, including a product with no options and one with a USD price missing
- [x] `sortProducts` is tested in both currencies, with ties, a missing price and an unavailable product, and does not change the list it was given
- [x] A draft product's address gives 404 (`tests/products.spec.ts`. No product has a page before 5.4, so 5.4 must run this again)
- [x] The same product data gives the same module output in the store and in the preview
- [x] Replacing the catalogue with an in-memory version makes the store show it, with no other change

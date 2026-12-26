# 5.4 Product and collection pages

**Goal:** one editable layout for all products, and one for all collections.

**Depends on:** 5.2, 5.3
**Read first:** `context/architecture.md`, `context/writing-a-module.md`, `context/content-format.md`

## Templates

| Template | Required module | May also hold |
| --- | --- | --- |
| Product | Product details | Any ordinary module, Related products |
| Collection | Collection grid | Any ordinary module |

The editor lists templates in the page switcher under "Templates". A picker chooses which product or collection to preview. The choice is not saved.

## Product details and its blocks

| Block | Shows and does |
| --- | --- |
| Product images | Main photo and thumbnails; swipe on mobile; keyboard arrows |
| Title | H1 |
| Price | Price for the chosen variant, or "From" a lowest price; compare-at struck through |
| Option picker | Buttons in a group for each option |
| Quantity | 1 to 99 |
| Add to cart | Calls `addToCart(productId, variantId, quantity)`, which task 5.5 connects to the real cart; changes to "Unavailable" when it cannot be bought |
| Description | Formatted text |
| Extra details | Titled rows that open and close |
| SKU | For the chosen variant |

Settings for the module: images left or right, image size, sticky details on desktop.

## Steps

1. Routes `/[locale]/products/[slug]` and `/[locale]/collections/[slug]`, built in advance for every active product and collection.
2. Product details holds the chosen options in one small client component. Blocks read it from context.
3. The chosen variant is in the address as `?variant=`, so it can be shared. Read it in the client part after loading, inside `<Suspense>`, so the page itself stays static.
4. Collection grid: columns on desktop and mobile, 12 to 48 per page, and a sort menu. Settings: the order shown first (Relevant unless the owner changes it), and whether shoppers see the menu.
   - The sort menu has Relevant, Newest, Price low to high, Price high to low. It uses `sortProducts()` from task 5.1.
   - In the order shown first, pages are built in advance, with real addresses: `/collections/<slug>/page/2`. If that order is by price, they use the default country's prices.
   - After a shopper picks another order, the browser sorts the whole collection, not only the products on the page, and shows its first page. The address becomes `?sort=price-asc`, with `&page=2` for later pages, so Back and sharing work.
   - The sort menu is a normal `<select>` with a label. It is hidden without JavaScript.
5. The shared product card in `builder/store/`: photo, name, price or "From" price, compare-at price, badge, "Unavailable". The whole card is one link. Collection grid and Related products use it.
6. Related products: others from the same collection, without the current one, up to 4 or 8. The module hides itself when there are none.
7. Product structured data, with the price and currency for the store's default country.

## Watch for

- Name, price and description must be in the HTML before JavaScript runs.
- Blocks in Product details need the chosen variant. On the server they draw the first variant that can be bought.
- Prices use `<Price>` from task 5.3.
- Sorting by price must follow a change of country at once.
- Tell search engines that `?sort=` addresses are the same page, with a canonical address.
- Announce the new order to screen readers and keep focus on the menu.
- In the template editor there is no product in the address. Use the picked product through `store.current`.
- Crossed-out prices need hidden text for screen readers: "Was", "Now".
- A one-photo product has no thumbnails or arrows. A product with no photo shows a plain placeholder.
- Changing the option announces the new price to screen readers.

## Checks

- [x] Moving a block in the template changes every product page
- [x] Product details can be edited and not deleted
- [x] Changing the option updates price, SKU, photo and button
- [x] A product with no USD price shows as unavailable for the USA and can be bought in Canada
- [x] With 30 products and 12 per page, "Price, low to high" shows the cheapest of all 30 first
- [x] Going to a product and pressing Back keeps the chosen order and page
- [x] An unknown `?sort=` value shows the normal order
- [x] Page 2 of a collection has its own address and works without JavaScript

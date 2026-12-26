# 6.4 Product and collection modules

**Goal:** show products and collections on any page.

**Depends on:** 5.4, 6.2
**Read first:** `context/writing-a-module.md`, `context/puck.md`

## Modules

| Module | Holds | Settings |
| --- | --- | --- |
| Featured products | Heading, button | A collection or chosen products, how many (2 to 12), columns on desktop and mobile, swipe on mobile |
| Collection list | Heading, collection cards (which collection, optional other image) | Columns, image shape |

## Product card

Extend the shared card from task 5.4 and use it in Featured products too. Add theme settings: image shape, show the second photo on hover, show the summary, show the badge. Keep the stars setting from task 5.7.

Screen readers must read each card as one link, once.

## Steps

1. Product and collection pickers for settings, with photo and search, using an `external` or custom field.
2. The card settings, then the two modules.
3. Read products from `store.products`. The editor fills it from the draft, so a new product appears at once.

## Watch for

- Save IDs only. Names and prices always come from the catalogue.
- A chosen product that is deleted or a draft: leave it out of the store, and show it as missing in the editor.
- When nothing is left to show, hide the module in the store and explain in the editor.
- Quick add from a card is not in this MVP.

## Checks

- [x] Changing a product's name or price changes every card
- [x] Reordering a collection changes the order in Featured products
- [x] Prices follow the country on all cards together
- [x] Screenshot tests at 360, 768 and 1280 px, with 1, 2, 5 and 12 products

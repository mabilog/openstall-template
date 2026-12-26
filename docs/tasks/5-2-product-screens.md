# 5.2 Products and Collections screens

**Goal:** the owner manages products and collections without code.

**Depends on:** 5.1, 2.4, 4.4
**Read first:** `context/content-format.md`

## Products list

Photo, name, status, price, collections. Search, reorder, add, duplicate, delete.

## Product form

| Section | Fields |
| --- | --- |
| Basics | Name, short summary, description with formatting, badge, status |
| Photos | Add several, reorder, describe. The first is the main one |
| Options | Up to two, each with a name and values |
| Prices | A table: one row per variant; CAD, USD, compare-at in each, SKU, available |
| Extra details | Titled rows, such as ingredients, allergens, storage, net weight |
| Collections | Tick the ones it belongs to |
| Search | Address, title, description, social image |

A live view of the product page sits on the right.

## Collections form

Title, description, image, products in order, address and search details.

## Steps

1. Build both screens on the same draft and Save as pages. Undo is only for page editing; here, offer "Discard changes" for the product.
2. When options change, rebuild the variant table. Keep prices for combinations that still exist.
3. "Same price for all" above the table.
4. Tick boxes for collections write to `collections.json`.

## Watch for

- Removing an option value deletes its variants. Name them in the confirmation.
- Renaming a value keeps its ID, so prices and carts are safe.
- Accept `18`, `18.00` and `18,00`. Refuse more than two decimals. Store cents, never floats.
- A compare-at price that is not higher than the price gives a warning.
- Set `publishedAt` when a product first becomes active, and never change it after that. Hiding and showing a product again must not make it "new".
- Duplicating a product gives a new ID, address and variant IDs, starts as a draft and has no `publishedAt`.
- Deleting a product lists the modules and collections that show it.
- A missing CAD or USD price warns: "Not for sale in the USA".

## Checks

- [x] An owner adds a fourth cookie with photos, two box sizes and both prices. It shows in the preview before Save, and in the store after Save on a local computer
- [x] Adding a third box size keeps the existing prices
- [x] `18,00` typed in the French editor is saved as 1800
- [x] All of the form works with the keyboard

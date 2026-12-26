# 5.5 Cart page

**Goal:** a shopper can fill a cart and see correct totals. There is no payment yet.

**Depends on:** 5.4
**Read first:** `questions.md` (3), `context/content-format.md`, `context/architecture.md`

## What is stored in the browser

```ts
type StoredCart = { version: 1; lines: { productId: string; variantId: string; quantity: number }[] };
```

Nothing else. No names, no prices.

## Totals

One pure function in `builder/cart/totals.ts`, which the Stripe step will reuse on the server:

```ts
function cartTotals(input: {
  lines: StoredCart["lines"];
  products: Product[];
  currency: "CAD" | "USD";
  shipping: { flat: Cents; freeFrom: Cents | null };
}): {
  lines: { productId: string; variantId: string; quantity: number; unit: Cents; total: Cents }[];
  problems: { productId: string; variantId: string; reason: "missing" | "unavailable" | "no-price" }[];
  subtotal: Cents;
  shipping: Cents;
  untilFree: Cents | null; // null when already free or never free
  total: Cents;
};
```

- Shipping is free when the subtotal is equal to or above the limit.
- An empty cart has no shipping charge.
- Lines with a problem are shown with the reason and left out of the totals.

## Steps

1. The route `/[locale]/cart`, drawn from `content/templates/cart.json`, which holds the required `Cart` module.
2. Cart state in one client module, in step between open tabs. Give the cart page only the product fields it shows, not whole descriptions.
3. Add to cart: adding the same variant raises the quantity, up to 99. Confirm with a message and a link to the cart. Do not move the shopper to another page.
4. Cart module: photo, name, options, unit price, quantity, line total, remove with undo.
5. Subtotal, shipping, amount left for free shipping, total, "Taxes are not included".
6. The end of the cart shows three things: the totals, an editable note ("Online checkout is coming soon. Email us to order"), and an "Order by email" button. Each of the last two can be switched off in the module settings.
7. Empty cart: a message and a link chosen by the owner.
8. `useCartCount()`, for the cart link that task 6.1 puts in the header.

## Order by email

The button is a `mailto:` link to the store email in `site.json`. It opens the shopper's own email app with a draft in their language:

- Subject: "Order request" and the store name
- One line per item: name, options, SKU, quantity, line total
- Subtotal, shipping, total and currency, worked out by `cartTotals()`
- Empty lines for name, delivery address and phone

Rules:

- Encode every value with `encodeURIComponent`, and use `\r\n` for line breaks.
- Some email apps cut long links. Above 1,800 characters, leave out the SKUs, then shorten the list and say "See the full list below" with a "Copy order" button on the page.
- Always show the email address and "Copy order" beside the button, for shoppers with no email app set up.
- Text under the button: "This sends a request. We will reply to confirm and arrange payment." Keep the cart after pressing it, because the page cannot know whether the email was sent.
- Hide the button when the store has no email, the cart is empty, or every line has a problem.
- The store owner must treat prices in the email as unconfirmed, since a shopper can edit it. Say so in the owner guide.

## Watch for

- The cart is unknown while the server renders. Show a quiet loading state, not "Your cart is empty".
- For a product that no longer exists there is no name to show. Say "An item that is no longer sold".
- Damaged or old stored data: ignore bad lines and keep good ones.
- A quantity box emptied while typing must not remove the line.

## Checks

- [x] A subtotal of 99.99 has 10.00 shipping; 100.00 has none, in CAD and in USD
- [x] Changing prices or quantities in local storage to nonsense never changes a price and never crashes
- [x] A product deleted after it was added shows as no longer available
- [x] Removing the last item gives the empty state, with focus in a sensible place
- [x] `cartTotals()` has unit tests with no browser, including an empty cart, a limit of zero and a limit of null
- [x] Two tabs show the same cart
- [x] The cart page has `noindex`
- [x] The email draft has the right items and totals, in English and French, with accents and `&` in product names intact
- [x] A cart with 30 different lines still gives a usable email or copied order

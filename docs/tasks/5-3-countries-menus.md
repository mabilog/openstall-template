# 5.3 Countries, menus and store settings

**Goal:** shoppers choose Canada or the USA, and the owner manages menus and store details.

**Depends on:** 5.1, 4.4
**Read first:** `context/content-format.md`

## Country

- Canada shows CAD, the USA shows USD. The first visit uses the owner's default. There is no pop-up and no guessing from location.
- The choice is kept in the browser's local storage and is separate from the language.
- `useCountry()` gives the country, currency and a way to change it.
- Store pages are static, so the server does not know the country. Every price goes through one `<Price>` component that draws both currencies. A tiny inline script in `<head>` sets `data-country` on `<html>` before the page is drawn, and CSS shows the right one. Nothing jumps, and without JavaScript the default country shows.
- Changing the country keeps the cart and shows it in the new currency.

## Menus screen

- Two menus to start: Main and Footer. The owner can add more.
- Each link has a label in each language and points to a page, product, collection, the cart or an address.
- One level of dropdown. Drag to reorder, with buttons as the alternative.
- A link picker with search. It replaces the plain `linkTo()` control from task 2.1 everywhere, and the saved format stays the same.

The country switcher goes in the plain header from task 2.1 until 6.1 finishes it.

## Store settings screen

Store name, contact email, default language, French on or off, default country, flat shipping and free-shipping limit in each currency, redirects.

## Watch for

- Accept only `https:`, `mailto:` and `tel:` for typed addresses. Refuse `javascript:` and similar, on the server too.
- Links to other sites open in the same tab unless the owner chooses otherwise.
- Local storage may be blocked. The store must still work, with the default country.
- An empty free-shipping limit means never free. Zero means always free. Say so by the field.

## Checks

- [x] The country stays after a reload and does not change the language
- [x] All prices on a page change together, without a mix of currencies at any moment
- [x] With Canada as default and the USA saved, a reload never shows a CAD price, not even briefly
- [x] A screen reader hears one price, not two
- [x] Deleting a page that is in a menu shows a warning, and the store leaves the link out
- [x] An address starting with `javascript:` is refused in the form and by the server

The checks about prices run on a product page, in `tests/shop.spec.ts`.
